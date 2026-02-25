import { useState } from "react";
import type { FormEvent } from "react";
import { Link as RouterLink, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useVault } from "../contexts/VaultContext";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Typography from "@mui/material/Typography";
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import Alert from "@mui/material/Alert";
import CircularProgress from "@mui/material/CircularProgress";
import Link from "@mui/material/Link";
import ShieldIcon from "@mui/icons-material/Shield";
import VisibilityIcon from "@mui/icons-material/Visibility";
import VisibilityOffIcon from "@mui/icons-material/VisibilityOff";

export default function Login() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPw, setShowPw] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const { login } = useAuth();
    const { unlockVault } = useVault();
    const navigate = useNavigate();

    async function handleSubmit(e: FormEvent) {
        e.preventDefault();
        setError("");
        setLoading(true);
        try {
            await login(email, password);
            // Await unlock before navigating — fast now (~0.5s), prevents flash of lock screen
            try { await unlockVault(password); } catch { /* no vault yet, dashboard handles it */ }
            navigate("/dashboard");
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : "Login failed";
            if (msg.includes("invalid-credential") || msg.includes("wrong-password")) {
                setError("Invalid email or password.");
            } else if (msg.includes("user-not-found")) {
                setError("No account found with this email.");
            } else if (msg.includes("too-many-requests")) {
                setError("Too many attempts. Please try again later.");
            } else {
                setError("Login failed. Please check your credentials.");
            }
        } finally {
            setLoading(false);
        }
    }

    return (
        <Box sx={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", px: 3, py: 6 }}>
            <Card sx={{ width: "100%", maxWidth: 420 }} className="animate-fade-in">
                <CardContent sx={{ p: { xs: 3, sm: 5 } }}>
                    <Box textAlign="center" mb={5}>
                        <Box
                            component={RouterLink}
                            to="/"
                            sx={{ display: "inline-flex", alignItems: "center", gap: 1, textDecoration: "none", color: "inherit", mb: 2 }}
                        >
                            <ShieldIcon sx={{ color: "primary.light", fontSize: 32 }} />
                            <Typography variant="h5" className="gradient-text" fontWeight={800}>Vaultly</Typography>
                        </Box>
                        <Typography variant="h5" fontWeight={800}>Welcome back</Typography>
                        <Typography variant="body2" color="text.secondary" mt={0.5}>
                            Sign in to access your vault
                        </Typography>
                    </Box>

                    {error && (
                        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError("")}>{error}</Alert>
                    )}

                    <Box component="form" onSubmit={handleSubmit}>
                        <TextField
                            label="Email Address"
                            type="email"
                            fullWidth
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            autoComplete="email"
                            sx={{ mb: 2.5 }}
                        />
                        <TextField
                            label="Master Password"
                            type={showPw ? "text" : "password"}
                            fullWidth
                            required
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            autoComplete="current-password"
                            sx={{ mb: 3 }}
                            slotProps={{
                                input: {
                                    endAdornment: (
                                        <InputAdornment position="end">
                                            <IconButton onClick={() => setShowPw(!showPw)} edge="end" size="small">
                                                {showPw ? <VisibilityOffIcon fontSize="small" /> : <VisibilityIcon fontSize="small" />}
                                            </IconButton>
                                        </InputAdornment>
                                    ),
                                },
                            }}
                        />
                        <Button
                            type="submit"
                            variant="contained"
                            fullWidth
                            size="large"
                            disabled={loading}
                            sx={{ py: 1.5, mb: 3 }}
                        >
                            {loading ? <CircularProgress size={24} color="inherit" /> : "Sign In"}
                        </Button>
                    </Box>

                    <Typography variant="body2" color="text.secondary" textAlign="center">
                        {"Don't have an account? "}
                        <Link component={RouterLink} to="/register" sx={{ fontWeight: 600 }}>
                            Create one
                        </Link>
                    </Typography>
                </CardContent>
            </Card>
        </Box>
    );
}
