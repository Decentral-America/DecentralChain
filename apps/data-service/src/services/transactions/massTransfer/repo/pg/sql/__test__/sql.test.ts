import { knex } from 'knex';
import sql from '..';
import { filters } from '../filters';

const filterValues = {
  assetId: 'assetId',
  recipient: 'recipient',
};

test('Sql search supports type-specific filters', () => {
  expect(sql.search(filterValues)).toMatchSnapshot();
});

describe('Sql recipient filter with hostile input', () => {
  const pg = knex({ client: 'pg' });
  const payloads = ["x' or '1'='1", "x'; drop table txs_10; --", "x\\'; drop table txs_10; --"];
  const literal = (v: string) => pg.raw('?', [v]).toString();

  it.each(payloads)('keeps %s out of the SQL text, as a binding only', (payload) => {
    const { sql: text, bindings } = filters.recipient(payload)(pg('txs_11')).toSQL();

    expect(text).not.toContain(payload);
    expect(text).not.toContain('drop table');
    expect(bindings).toEqual([payload, payload]);
  });

  it.each(payloads)('escapes %s in the final query', (payload) => {
    const query = sql.search({ limit: 10, recipient: payload, sort: 'desc' });

    expect(query).not.toContain(`'${payload}'`);
    expect(query.split(literal(payload))).toHaveLength(3);
  });
});
