import React from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { logError } from "@/components/services/errorLogger";

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { 
      hasError: false, 
      error: null, 
      errorInfo: null,
      errorId: null
    };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true };
  }

  async componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught:', error, errorInfo);

    const errorId = await logError({
      type: "react_boundary",
      error,
      componentStack: errorInfo?.componentStack,
      extra: { caught_by: "ErrorBoundary" }
    });

    this.setState({ error, errorInfo, errorId });
  }

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[rgb(10,14,39)] flex items-center justify-center p-6">
          <Card className="max-w-2xl w-full soro-card border-2 border-red-400">
            <CardHeader>
              <CardTitle className="flex items-center gap-3 text-red-400">
                <AlertTriangle className="w-8 h-8" />
                <div>
                  <div className="text-2xl">Something Went Wrong</div>
                  <div className="text-sm font-normal text-white opacity-75 mt-1">
                    The application encountered an unexpected error
                  </div>
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Safe, Calm Message */}
              <div className="bg-white bg-opacity-10 rounded-lg p-4 text-white">
                <p className="text-lg font-semibold mb-2">🛡️ Your data is safe</p>
                <p className="text-sm opacity-90">
                  This error has been logged to our audit system. Your medical information 
                  and settings have been preserved. You can safely reload the app.
                </p>
              </div>

              {/* Error ID for Support */}
              {this.state.errorId && (
                <div className="bg-yellow-900 bg-opacity-30 border border-yellow-600 rounded-lg p-4">
                  <p className="text-yellow-300 text-sm font-semibold mb-1">
                    Error Reference ID
                  </p>
                  <code className="text-yellow-100 text-xs break-all">
                    {this.state.errorId}
                  </code>
                  <p className="text-yellow-300 text-xs mt-2 opacity-75">
                    Quote this ID if you need support
                  </p>
                </div>
              )}

              {/* Error Details (collapsed by default, dev-friendly) */}
              {process.env.NODE_ENV === 'development' && this.state.error && (
                <details className="bg-gray-900 rounded-lg p-4">
                  <summary className="text-white text-sm font-semibold cursor-pointer mb-2">
                    Developer Details
                  </summary>
                  <div className="text-xs text-gray-300 space-y-2">
                    <div>
                      <span className="text-red-400">Error:</span>{' '}
                      {this.state.error.toString()}
                    </div>
                    {this.state.error.stack && (
                      <pre className="text-[10px] overflow-auto max-h-40 bg-black bg-opacity-50 p-2 rounded">
                        {this.state.error.stack}
                      </pre>
                    )}
                  </div>
                </details>
              )}

              {/* Recovery Actions */}
              <div className="flex flex-col sm:flex-row gap-3">
                <Button
                  onClick={this.handleReload}
                  className="flex-1 soro-btn flex items-center justify-center gap-2"
                >
                  <RefreshCw className="w-4 h-4" />
                  Reload Application
                </Button>
                <Button
                  onClick={this.handleGoHome}
                  variant="outline"
                  className="flex-1 bg-white hover:bg-gray-100 flex items-center justify-center gap-2"
                >
                  <Home className="w-4 h-4" />
                  Go to Dashboard
                </Button>
              </div>

              {/* Emergency Contact Info */}
              <div className="border-t border-white border-opacity-20 pt-4">
                <p className="text-white text-xs opacity-75">
                  <strong>In a medical emergency:</strong> This error does not affect emergency 
                  services. You can still call emergency services directly or use the SOS button 
                  after reloading.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;