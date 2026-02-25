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
import LinearProgress from "@mui/material/LinearProgress";
import ShieldIcon from "@mui/icons-material/Shield";
import VisibilityIcon from "@mui/icons-material/Visibility";
import VisibilityOffIcon from "@mui/icons-material/VisibilityOff";

function getStrength(pw: string): number {
    let score = 0;
    if (pw.length >= 8) score++;
    if (pw.length >= 12) score++;
    if (/[A-Z]/.test(pw)) score++;
    if (/[0-9]/.test(pw)) score++;
    if (/[^A-Za-z0-9]/.test(pw)) score++;
    return score;
}
function strengthLabel(s: number): string {
    if (s <= 1) return "Weak";
    if (s <= 2) return "Fair";
    if (s <= 3) return "Good";
    if (s <= 4) return "Strong";
    return "Very Strong";
}
function strengthColor(s: number): "error" | "warning" | "info" | "success" {
    if (s <= 1) return "error";
    if (s <= 2) return "warning";
    if (s <= 3) return "info";
    return "success";
}

export default function Register() {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirm, setConfirm] = useState("");
    const [showPw, setShowPw] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const { register } = useAuth();
    const { setupMasterPassword } = useVault();
    const navigate = useNavigate();

    const strength = getStrength(password);

    async function handleSubmit(e: FormEvent) {
        e.preventDefault();
        setError("");
        if (password !== confirm) { setError("Passwords do not match."); return; }
        if (password.length < 8) { setError("Password must be at least 8 characters."); return; }
        setLoading(true);
        try {
            await register(email, password, name);
            await setupMasterPassword(password);
            navigate("/dashboard");
        } catch (err: unknown) {
            const code = (err as { code?: string }).code || "";
            const msg = err instanceof Error ? err.message : "";
            const combined = code + msg;
            if (combined.includes("email-already-in-use")) {
                setError("An account with this email already exists.");
            } else if (combined.includes("weak-password")) {
                setError("Password is too weak. Please use at least 8 characters.");
            } else if (combined.includes("invalid-email")) {
                setError("Please enter a valid email address.");
            } else if (combined.includes("operation-not-allowed") || combined.includes("admin-restricted")) {
                setError("Email/Password sign-in is not enabled. Please contact the administrator.");
            } else {
                setError(`Registration failed: ${code || msg || "unknown error"}`);
            }
        } finally {
            setLoading(false);
        }
    }

    return (
        <Box sx={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", px: 3, py: 6 }}>
            <Card sx={{ width: "100%", maxWidth: 460 }} className="animate-fade-in">
                <CardContent sx={{ p: { xs: 3, sm: 5 } }}>
                    <Box textAlign="center" mb={4}>
                        <Box
                            component={RouterLink}
                            to="/"
                            sx={{ display: "inline-flex", alignItems: "center", gap: 1, textDecoration: "none", color: "inherit", mb: 2 }}
                        >
                            <ShieldIcon sx={{ color: "primary.light", fontSize: 32 }} />
                            <Typography variant="h5" className="gradient-text" fontWeight={800}>Vaultly</Typography>
                        </Box>
                        <Typography variant="h5" fontWeight={800}>Create your account</Typography>
                        <Typography variant="body2" color="text.secondary" mt={0.5}>
                            Your password is your vault key — keep it safe
                        </Typography>
                    </Box>

                    {error && (
                        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError("")}>{error}</Alert>
                    )}

                    <Box component="form" onSubmit={handleSubmit}>
                        <TextField
                            label="Full Name"
                            type="text"
                            fullWidth
                            required
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            autoComplete="name"
                            sx={{ mb: 2.5 }}
                        />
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
                            autoComplete="new-password"
                            helperText="This encrypts your vault — cannot be recovered if lost"
                            sx={{ mb: 1 }}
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
                        {password && (
                            <Box mb={2.5}>
                                <LinearProgress
                                    variant="determinate"
                                    value={(strength / 5) * 100}
                                    color={strengthColor(strength)}
                                    sx={{ height: 6, borderRadius: 3, mb: 0.5 }}
                                />
                                <Typography variant="caption" color={`${strengthColor(strength)}.main`}>
                                    Password strength: {strengthLabel(strength)}
                                </Typography>
                            </Box>
                        )}
                        <TextField
                            label="Confirm Password"
                            type={showConfirm ? "text" : "password"}
                            fullWidth
                            required
                            value={confirm}
                            onChange={(e) => setConfirm(e.target.value)}
                            autoComplete="new-password"
                            error={confirm.length > 0 && confirm !== password}
                            helperText={confirm.length > 0 && confirm !== password ? "Passwords do not match" : " "}
                            sx={{ mb: 3 }}
                            slotProps={{
                                input: {
                                    endAdornment: (
                                        <InputAdornment position="end">
                                            <IconButton onClick={() => setShowConfirm(!showConfirm)} edge="end" size="small">
                                                {showConfirm ? <VisibilityOffIcon fontSize="small" /> : <VisibilityIcon fontSize="small" />}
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
                            {loading ? <CircularProgress size={24} color="inherit" /> : "Create Account"}
                        </Button>
                    </Box>

                    <Typography variant="body2" color="text.secondary" textAlign="center">
                        {"Already have an account? "}
                        <Link component={RouterLink} to="/login" sx={{ fontWeight: 600 }}>
                            Sign in
                        </Link>
                    </Typography>
                </CardContent>
            </Card>
        </Box>
    );
}
