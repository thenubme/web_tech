import { useState, useCallback, useEffect } from "react";
import {
    generatePassword as genPw,
    analyzePasswordStrength,
} from "../lib/crypto";
import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Slider from "@mui/material/Slider";
import Switch from "@mui/material/Switch";
import Stack from "@mui/material/Stack";
import LinearProgress from "@mui/material/LinearProgress";
import Divider from "@mui/material/Divider";
import Tooltip from "@mui/material/Tooltip";
import Snackbar from "@mui/material/Snackbar";
import Alert from "@mui/material/Alert";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import RefreshIcon from "@mui/icons-material/Refresh";
import CheckIcon from "@mui/icons-material/Check";

export default function Generator() {
    const [length, setLength] = useState(20);
    const [uppercase, setUppercase] = useState(true);
    const [lowercase, setLowercase] = useState(true);
    const [numbers, setNumbers] = useState(true);
    const [symbols, setSymbols] = useState(true);
    const [excludeAmbiguous, setExcludeAmbiguous] = useState(false);
    const [password, setPassword] = useState("");
    const [copied, setCopied] = useState(false);
    const [snackbar, setSnackbar] = useState(false);

    const generate = useCallback(() => {
        const pw = genPw({ length, uppercase, lowercase, numbers, symbols, excludeAmbiguous });
        setPassword(pw);
        setCopied(false);
    }, [length, uppercase, lowercase, numbers, symbols, excludeAmbiguous]);

    useEffect(() => {
        generate();
    }, [generate]);

    async function handleCopy() {
        await navigator.clipboard.writeText(password);
        setCopied(true);
        setSnackbar(true);
        setTimeout(() => setCopied(false), 2000);
    }

    const strength = analyzePasswordStrength(password);

    const toggles = [
        { label: "Uppercase Letters (A-Z)", checked: uppercase, onChange: setUppercase },
        { label: "Lowercase Letters (a-z)", checked: lowercase, onChange: setLowercase },
        { label: "Numbers (0-9)", checked: numbers, onChange: setNumbers },
        { label: "Symbols (!@#$%...)", checked: symbols, onChange: setSymbols },
        { label: "Exclude Ambiguous (0, O, l, 1, I)", checked: excludeAmbiguous, onChange: setExcludeAmbiguous },
    ];

    return (
        <Container maxWidth="sm" sx={{ pt: 14, pb: 10 }}>
            <Box textAlign="center" mb={6}>
                <Typography variant="h4" fontWeight={800} mb={1}>
                    Password Generator
                </Typography>
                <Typography variant="body1" color="text.secondary">
                    Create strong, unique passwords instantly
                </Typography>
            </Box>

            {/* Output Card */}
            <Card sx={{ mb: 3, textAlign: "center" }}>
                <CardContent sx={{ p: 4 }}>
                    <Box
                        sx={{
                            fontFamily: "'JetBrains Mono', monospace",
                            fontSize: { xs: "1rem", sm: "1.25rem" },
                            fontWeight: 600,
                            color: "primary.light",
                            wordBreak: "break-all",
                            p: 2.5,
                            bgcolor: "rgba(0,0,0,0.3)",
                            borderRadius: 2,
                            mb: 2.5,
                            minHeight: 70,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            lineHeight: 1.6,
                        }}
                    >
                        {password}
                    </Box>

                    {/* Strength Meter */}
                    <Box mb={3}>
                        <LinearProgress
                            variant="determinate"
                            value={(strength.score / 4) * 100}
                            sx={{
                                mb: 0.5,
                                "& .MuiLinearProgress-bar": { bgcolor: strength.color },
                            }}
                        />
                        <Typography variant="caption" sx={{ color: strength.color, fontWeight: 600 }}>
                            {strength.label}
                        </Typography>
                    </Box>

                    <Stack direction="row" spacing={1.5} justifyContent="center">
                        <Button variant="contained" startIcon={<RefreshIcon />} onClick={generate}>
                            Regenerate
                        </Button>
                        <Tooltip title={copied ? "Copied!" : "Copy to clipboard"}>
                            <Button
                                variant="outlined"
                                startIcon={copied ? <CheckIcon /> : <ContentCopyIcon />}
                                onClick={handleCopy}
                                color={copied ? "success" : "primary"}
                                sx={{ borderColor: copied ? "success.main" : undefined }}
                            >
                                {copied ? "Copied!" : "Copy"}
                            </Button>
                        </Tooltip>
                    </Stack>
                </CardContent>
            </Card>

            {/* Controls Card */}
            <Card>
                <CardContent sx={{ p: 4 }}>
                    {/* Length Slider */}
                    <Box mb={3}>
                        <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
                            <Typography variant="body1" fontWeight={500}>
                                Password Length
                            </Typography>
                            <Typography
                                variant="h6"
                                sx={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, color: "primary.light" }}
                            >
                                {length}
                            </Typography>
                        </Stack>
                        <Slider
                            value={length}
                            onChange={(_, v) => setLength(v as number)}
                            min={4}
                            max={64}
                            sx={{
                                "& .MuiSlider-thumb": {
                                    width: 22,
                                    height: 22,
                                    background: "linear-gradient(135deg, #6366f1, #a78bfa)",
                                    boxShadow: "0 0 16px rgba(99,102,241,0.3)",
                                    "&:hover": { boxShadow: "0 0 24px rgba(99,102,241,0.5)" },
                                },
                                "& .MuiSlider-track": {
                                    background: "linear-gradient(90deg, #6366f1, #a78bfa)",
                                    border: "none",
                                },
                            }}
                        />
                    </Box>

                    <Divider sx={{ mb: 2 }} />

                    {/* Toggle Switches */}
                    {toggles.map((t, i) => (
                        <Stack
                            key={i}
                            direction="row"
                            alignItems="center"
                            justifyContent="space-between"
                            sx={{
                                py: 1.5,
                                borderBottom: i < toggles.length - 1 ? "1px solid" : "none",
                                borderColor: "divider",
                            }}
                        >
                            <Typography variant="body2" fontWeight={500}>
                                {t.label}
                            </Typography>
                            <Switch
                                checked={t.checked}
                                onChange={(e) => t.onChange(e.target.checked)}
                                color="primary"
                            />
                        </Stack>
                    ))}
                </CardContent>
            </Card>

            {/* Snackbar */}
            <Snackbar
                open={snackbar}
                autoHideDuration={2000}
                onClose={() => setSnackbar(false)}
                anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
            >
                <Alert severity="success" onClose={() => setSnackbar(false)}>
                    Password copied to clipboard!
                </Alert>
            </Snackbar>
        </Container>
    );
}
