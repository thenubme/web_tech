import { Component, type ReactNode, type ErrorInfo } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";

interface Props {
    children: ReactNode;
}

interface State {
    hasError: boolean;
    error: Error | null;
}

export default class ErrorBoundary extends Component<Props, State> {
    constructor(props: Props) {
        super(props);
        this.state = { hasError: false, error: null };
    }

    static getDerivedStateFromError(error: Error): State {
        return { hasError: true, error };
    }

    componentDidCatch(error: Error, info: ErrorInfo) {
        console.error("Vaultly Error:", error, info);
    }

    render() {
        if (this.state.hasError) {
            return (
                <Box
                    sx={{
                        minHeight: "100vh",
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        justifyContent: "center",
                        p: 4,
                        textAlign: "center",
                        bgcolor: "#05070e",
                        color: "#f1f5f9",
                    }}
                >
                    <Typography variant="h4" fontWeight={800} mb={2}>
                        Something went wrong
                    </Typography>
                    <Typography
                        variant="body1"
                        color="#94a3b8"
                        mb={1}
                        sx={{ maxWidth: 500 }}
                    >
                        {this.state.error?.message || "An unexpected error occurred."}
                    </Typography>
                    <Typography
                        variant="caption"
                        color="#64748b"
                        mb={4}
                        sx={{
                            maxWidth: 600,
                            fontFamily: "'JetBrains Mono', monospace",
                            wordBreak: "break-all",
                        }}
                    >
                        {this.state.error?.stack?.split("\n")[0]}
                    </Typography>
                    <Button
                        variant="contained"
                        onClick={() => window.location.reload()}
                    >
                        Reload Page
                    </Button>
                </Box>
            );
        }

        return this.props.children;
    }
}
