import { AlertTriangle, RefreshCw } from 'lucide-react';
import React from 'react';
import { useT } from '@/components/contexts/LanguageContext';
import { Button } from '@/components/ui/button';
import { logError } from '@/lib/error-logger';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: React.ErrorInfo | null;
}

function ErrorFallback({
  error,
  componentStack,
  onReset,
}: {
  error: Error | null;
  componentStack: string | null | undefined;
  onReset: () => void;
}) {
  const t = useT();
  return (
    <div role="alert" className="min-h-screen flex items-center justify-center bg-muted p-4">
      <div className="max-w-md w-full bg-background rounded-xl shadow-lg p-8 text-center space-y-4">
        <div className="mx-auto w-16 h-16 bg-destructive/10 rounded-full flex items-center justify-center">
          <AlertTriangle className="w-8 h-8 text-destructive" aria-hidden="true" />
        </div>
        <h1 className="text-xl font-bold text-foreground">{t('uiSomethingWentWrong')}</h1>
        <p className="text-muted-foreground text-sm">{t('uiAnUnexpectedErrorOccurredPlease')}</p>
        {import.meta.env.DEV && error && (
          <pre className="mt-4 p-3 bg-muted rounded text-xs text-left overflow-auto max-h-40 text-destructive">
            {error.toString()}
            {componentStack}
          </pre>
        )}
        <div className="flex gap-3 justify-center pt-2">
          <Button onClick={onReset} variant="outline">
            <RefreshCw className="w-4 h-4 mr-2" />
            {t('uiTryAgain')}
          </Button>
          <Button onClick={() => window.location.assign('/')}>{t('uiGoToDashboard')}</Button>
        </div>
      </div>
    </div>
  );
}

class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { error: null, errorInfo: null, hasError: false };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return { error, hasError: true };
  }

  override componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    this.setState({ errorInfo });
    logError(error, {
      componentStack: errorInfo.componentStack ?? undefined,
    });
  }

  handleReset = (): void => {
    this.setState({ error: null, errorInfo: null, hasError: false });
  };

  override render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <ErrorFallback
          error={this.state.error}
          componentStack={this.state.errorInfo?.componentStack}
          onReset={this.handleReset}
        />
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
