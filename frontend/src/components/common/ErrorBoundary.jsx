import { Component } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, RefreshCw, Home } from "lucide-react";

export default class ErrorBoundary extends Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true, error };
    }

    componentDidCatch(error, errorInfo) {
        console.error("[ErrorBoundary]", error, errorInfo);
    }

    handleRetry = () => {
        this.setState({ hasError: false, error: null });
    };

    render() {
        if (this.state.hasError) {
            return (
                <div className="min-h-screen flex items-center justify-center px-6">
                    <div className="text-center max-w-md">
                        <div className="w-16 h-16 mx-auto mb-6 rounded-2xl bg-stream-red/10 border border-stream-red/20 flex items-center justify-center">
                            <AlertTriangle className="w-8 h-8 text-stream-red" />
                        </div>
                        <h1
                            className="font-semibold mb-2"
                            style={{ fontSize: 22 }}>
                            Đã xảy ra lỗi
                        </h1>
                        <p
                            className="text-muted-foreground mb-8"
                            style={{ fontSize: 14, lineHeight: 1.6 }}>
                            Ứng dụng gặp sự cố không mong muốn. Vui lòng thử
                            tải lại trang hoặc quay về trang chủ.
                        </p>
                        {this.state.error && (
                            <div className="mb-6 p-4 bg-red-500/10 text-red-500 text-left rounded-lg overflow-auto max-h-40" style={{ fontSize: 12 }}>
                                {this.state.error.toString()}
                            </div>
                        )}
                        <div className="flex items-center justify-center gap-3">
                            <button
                                onClick={this.handleRetry}
                                className="h-10 px-5 rounded-full bg-stream-red text-white flex items-center gap-2 hover:bg-stream-red/90 transition-colors"
                                style={{ fontSize: 13, fontWeight: 500 }}>
                                <RefreshCw className="w-4 h-4" />
                                Thử lại
                            </button>
                            <Link
                                to="/"
                                onClick={this.handleRetry}
                                className="h-10 px-5 rounded-full border border-border flex items-center gap-2 hover:bg-accent transition-colors"
                                style={{ fontSize: 13, fontWeight: 500 }}>
                                <Home className="w-4 h-4" />
                                Trang chủ
                            </Link>
                        </div>
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}
