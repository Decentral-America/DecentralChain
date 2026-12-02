import { describe, expect, it, vi } from 'vitest';
import { HttpError } from '@/api/client';
import {
  getErrorMessage,
  getRetryDelay,
  getValidationErrors,
  handleApiError,
  isAuthError,
  isNetworkError,
  isValidationError,
  shouldRetry,
} from '../errorHandler';

const http = (status: number, data?: unknown) => new HttpError(status, 'x', data);
const networkError = () => new TypeError('Failed to fetch');

describe('getErrorMessage', () => {
  it.each([
    [401, 'Unauthorized - please log in again'],
    [403, 'Forbidden - you do not have permission'],
    [404, 'Resource not found'],
    [429, 'Too many requests - please try again later'],
    [500, 'Internal server error - please try again'],
    [502, 'Bad gateway - service temporarily unavailable'],
    [503, 'Service unavailable - please try again later'],
    [504, 'Gateway timeout - request took too long'],
  ])('maps HTTP %i', (status, message) => {
    expect(getErrorMessage(http(status))).toBe(message);
  });

  it('joins field errors on 400 and falls back to the server message', () => {
    expect(getErrorMessage(http(400, { errors: { a: ['one'], b: ['two'] } }))).toBe('one, two');
    expect(getErrorMessage(http(400, { message: 'bad amount' }))).toBe('bad amount');
  });

  it('uses the server message for 409, 422 and unknown statuses', () => {
    expect(getErrorMessage(http(409, { error: 'exists' }))).toBe('exists');
    expect(getErrorMessage(http(422, { message: 'invalid' }))).toBe('invalid');
    expect(getErrorMessage(http(418, { message: 'teapot' }))).toBe('teapot');
  });

  it('handles network, timeout, plain, string and unknown errors', () => {
    expect(getErrorMessage(networkError())).toBe('Network error - please check your connection');
    expect(getErrorMessage(new DOMException('t', 'TimeoutError'))).toBe(
      'Request timeout - please try again',
    );
    expect(getErrorMessage(new Error('boom'))).toBe('boom');
    expect(getErrorMessage('str')).toBe('str');
    expect(getErrorMessage(42)).toBe('An unexpected error occurred');
  });
});

describe('error classification and retry', () => {
  it('classifies errors', () => {
    expect(isNetworkError(networkError())).toBe(true);
    expect(isAuthError(http(401))).toBe(true);
    expect(isAuthError(http(403))).toBe(false);
    expect(isValidationError(http(400))).toBe(true);
    expect(isValidationError(http(422))).toBe(true);
    expect(getValidationErrors(http(422, { errors: { a: ['x'] } }))).toEqual({ a: ['x'] });
    expect(getValidationErrors(http(422))).toBeNull();
    expect(getValidationErrors(new Error('no'))).toBeNull();
  });

  it('retries network and 5xx errors only, up to the limit', () => {
    expect(shouldRetry(networkError(), 0)).toBe(true);
    expect(shouldRetry(http(503), 2)).toBe(true);
    expect(shouldRetry(http(503), 3)).toBe(false);
    expect(shouldRetry(http(400), 0)).toBe(false);
    expect(shouldRetry(new Error('x'), 0)).toBe(false);
  });

  it('backs off exponentially, capped at 10s', () => {
    expect([0, 1, 2, 10].map((n) => getRetryDelay(n))).toEqual([1000, 2000, 4000, 10000]);
  });

  it('toasts the message unless disabled, preferring the custom one', () => {
    const toast = vi.fn();
    expect(handleApiError(new Error('boom'), toast)).toBe('boom');
    expect(handleApiError(new Error('boom'), toast, { customMessage: 'custom' })).toBe('custom');
    handleApiError(new Error('quiet'), toast, { showToast: false });
    expect(toast.mock.calls).toEqual([
      ['boom', 'error'],
      ['custom', 'error'],
    ]);
  });
});
