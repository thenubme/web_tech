import { Link as RouterLink } from "react-router-dom";
import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import Grid from "@mui/material/Grid";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Stack from "@mui/material/Stack";
import Chip from "@mui/material/Chip";
import { alpha } from "@mui/material/styles";
import LockIcon from "@mui/icons-material/Lock";
import VpnKeyIcon from "@mui/icons-material/VpnKey";
import SyncIcon from "@mui/icons-material/Sync";
import ShieldIcon from "@mui/icons-material/Shield";
import BarChartIcon from "@mui/icons-material/BarChart";
import ShareIcon from "@mui/icons-material/Share";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import BoltIcon from "@mui/icons-material/Bolt";

const features = [
    {
        icon: <LockIcon sx={{ fontSize: 28 }} />,
        title: "Zero-Knowledge Encryption",
        desc: "Your data is encrypted locally with AES-256-GCM before it ever leaves your device. We never see your passwords.",
        color: "#6366f1",
    },
    {
        icon: <VpnKeyIcon sx={{ fontSize: 28 }} />,
        title: "Smart Password Generator",
        desc: "Generate strong, compliant passwords with customizable rules — length, character types, and exclusion presets.",
        color: "#8b5cf6",
    },
    {
        icon: <SyncIcon sx={{ fontSize: 28 }} />,
        title: "Cross-Device Sync",
        desc: "Access your vault seamlessly across all devices. Encrypted data syncs in real-time via secure channels.",
        color: "#06b6d4",
    },
    {
        icon: <ShieldIcon sx={{ fontSize: 28 }} />,
        title: "Multi-Factor Auth",
        desc: "Add extra security with TOTP, biometric authentication, or hardware security keys like YubiKey.",
        color: "#10b981",
    },
    {
        icon: <BarChartIcon sx={{ fontSize: 28 }} />,
        title: "Security Insights",
        desc: "Real-time health scores for all your passwords. Detect weak, reused, or compromised credentials instantly.",
        color: "#f59e0b",
    },
    {
        icon: <ShareIcon sx={{ fontSize: 28 }} />,
        title: "Secure Sharing",
        desc: "Share credentials safely with encrypted, time-limited links. Full audit trail and permission controls.",
        color: "#ef4444",
    },
];

const stats = [
    { value: "AES-256", label: "Encryption" },
    { value: "Zero", label: "Knowledge" },
    { value: "100%", label: "Client-Side" },
];

export default function Landing() {
    return (
        <Box>
            {/* ===== HERO ===== */}
            <Box
                sx={{
                    minHeight: "100vh",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    textAlign: "center",
                    pt: 12,
                    pb: 10,
                    px: 3,
                    position: "relative",
                    overflow: "hidden",
                    "&::before": {
                        content: '""',
                        position: "absolute",
                        top: "-200px",
                        right: "-200px",
                        width: 600,
                        height: 600,
                        background: "radial-gradient(circle, rgba(99,102,241,0.08), transparent 70%)",
                        pointerEvents: "none",
                    },
                    "&::after": {
                        content: '""',
                        position: "absolute",
                        bottom: "-300px",
                        left: "-200px",
                        width: 800,
                        height: 800,
                        background: "radial-gradient(circle, rgba(139,92,246,0.06), transparent 70%)",
                        pointerEvents: "none",
                    },
                }}
            >
                <Chip
                    icon={<BoltIcon sx={{ fontSize: 16 }} />}
                    label="Trusted by security professionals worldwide"
                    variant="outlined"
                    sx={{
                        mb: 3,
                        borderColor: alpha("#6366f1", 0.3),
                        color: "#a78bfa",
                        fontWeight: 500,
                        animation: "fadeIn 0.5s ease-out",
                    }}
                />

                <Typography
                    variant="h1"
                    sx={{
                        fontSize: { xs: "2.5rem", md: "4rem", lg: "4.5rem" },
                        lineHeight: 1.1,
                        mb: 2.5,
                        animation: "fadeInUp 0.7s ease-out",
                    }}
                >
                    Your passwords,
                    <br />
                    <span className="gradient-text">truly yours.</span>
                </Typography>

                <Typography
                    variant="h6"
                    sx={{
                        color: "text.secondary",
                        maxWidth: 600,
                        mx: "auto",
                        mb: 5,
                        fontWeight: 400,
                        lineHeight: 1.7,
                        fontSize: { xs: "1rem", md: "1.15rem" },
                        animation: "fadeInUp 0.7s ease-out 0.15s both",
                    }}
                >
                    Vaultly is a next-generation password manager built with zero-knowledge
                    encryption. Generate, store, and manage your credentials with military-grade
                    security and beautiful simplicity.
                </Typography>

                <Stack
                    direction={{ xs: "column", sm: "row" }}
                    spacing={2}
                    sx={{ animation: "fadeInUp 0.7s ease-out 0.3s both" }}
                >
                    <Button
                        component={RouterLink}
                        to="/register"
                        variant="contained"
                        size="large"
                        endIcon={<ArrowForwardIcon />}
                        sx={{ px: 4, py: 1.5, fontSize: "1rem" }}
                    >
                        Get Started Free
                    </Button>
                    <Button
                        component={RouterLink}
                        to="/login"
                        variant="outlined"
                        size="large"
                        sx={{ px: 4, py: 1.5, fontSize: "1rem", borderColor: alpha("#6366f1", 0.3) }}
                    >
                        Sign In
                    </Button>
                </Stack>

                <Stack
                    direction="row"
                    spacing={{ xs: 3, md: 6 }}
                    sx={{ mt: 10, animation: "fadeInUp 0.7s ease-out 0.45s both" }}
                >
                    {stats.map((s) => (
                        <Box key={s.label} textAlign="center">
                            <Typography
                                variant="h4"
                                className="gradient-text"
                                sx={{ fontWeight: 800, fontSize: { xs: "1.5rem", md: "2rem" } }}
                            >
                                {s.value}
                            </Typography>
                            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                                {s.label}
                            </Typography>
                        </Box>
                    ))}
                </Stack>
            </Box>

            {/* ===== FEATURES ===== */}
            <Container maxWidth="lg" sx={{ py: 15 }}>
                <Box textAlign="center" mb={8}>
                    <Typography
                        variant="overline"
                        sx={{ color: "primary.light", fontWeight: 600, letterSpacing: 3, mb: 1.5, display: "block" }}
                    >
                        Features
                    </Typography>
                    <Typography variant="h3" sx={{ mb: 2, fontSize: { xs: "1.8rem", md: "2.5rem" } }}>
                        Everything you need, nothing you don't
                    </Typography>
                    <Typography
                        variant="body1"
                        color="text.secondary"
                        sx={{ maxWidth: 550, mx: "auto" }}
                    >
                        Built with modern cryptography and a relentless focus on usability.
                        Every feature exists to make your digital life more secure.
                    </Typography>
                </Box>

                <Grid container spacing={3}>
                    {features.map((f, i) => (
                        <Grid size={{ xs: 12, sm: 6, md: 4 }} key={i}>
                            <Card
                                sx={{
                                    height: "100%",
                                    p: 1,
                                    position: "relative",
                                    overflow: "hidden",
                                    cursor: "default",
                                    "&::before": {
                                        content: '""',
                                        position: "absolute",
                                        top: 0,
                                        left: 0,
                                        right: 0,
                                        height: 3,
                                        background: `linear-gradient(90deg, ${f.color}, ${alpha(f.color, 0.3)})`,
                                        opacity: 0,
                                        transition: "opacity 0.3s ease",
                                    },
                                    "&:hover::before": { opacity: 1 },
                                    "&:hover": { transform: "translateY(-4px)" },
                                }}
                            >
                                <CardContent sx={{ p: 3 }}>
                                    <Box
                                        sx={{
                                            width: 52,
                                            height: 52,
                                            borderRadius: 2,
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "center",
                                            bgcolor: alpha(f.color, 0.12),
                                            color: f.color,
                                            mb: 2.5,
                                        }}
                                    >
                                        {f.icon}
                                    </Box>
                                    <Typography variant="h6" sx={{ mb: 1, fontWeight: 700 }}>
                                        {f.title}
                                    </Typography>
                                    <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.7 }}>
                                        {f.desc}
                                    </Typography>
                                </CardContent>
                            </Card>
                        </Grid>
                    ))}
                </Grid>
            </Container>

            {/* ===== CTA ===== */}
            <Box sx={{ py: 12, px: 3 }}>
                <Card
                    sx={{
                        maxWidth: 700,
                        mx: "auto",
                        p: { xs: 4, md: 8 },
                        textAlign: "center",
                        position: "relative",
                        overflow: "hidden",
                        background: `linear-gradient(135deg, ${alpha("#6366f1", 0.06)}, ${alpha("#8b5cf6", 0.06)})`,
                        "&::before": {
                            content: '""',
                            position: "absolute",
                            top: "-50%",
                            left: "-50%",
                            width: "200%",
                            height: "200%",
                            background: "radial-gradient(circle, rgba(99,102,241,0.04), transparent 60%)",
                            animation: "float 6s ease-in-out infinite",
                        },
                    }}
                >
                    <Typography variant="h4" sx={{ fontWeight: 800, mb: 2, position: "relative" }}>
                        Ready to take control of your security?
                    </Typography>
                    <Typography color="text.secondary" sx={{ mb: 4, position: "relative" }}>
                        Join thousands who trust Vaultly to protect their digital lives.
                        Free to start, no credit card required.
                    </Typography>
                    <Button
                        component={RouterLink}
                        to="/register"
                        variant="contained"
                        size="large"
                        endIcon={<ArrowForwardIcon />}
                        sx={{ px: 4, py: 1.5, position: "relative" }}
                    >
                        Create Your Vault
                    </Button>
                </Card>
            </Box>

            {/* ===== FOOTER ===== */}
            <Box
                component="footer"
                sx={{
                    py: 4,
                    px: 3,
                    textAlign: "center",
                    borderTop: "1px solid",
                    borderColor: "divider",
                }}
            >
                <Typography variant="body2" color="text.secondary">
                    © 2026 Vaultly. All rights reserved. Built with 🔒 and ❤️
                </Typography>
            </Box>
        </Box>
    );
}
