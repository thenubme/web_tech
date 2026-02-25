import { createTheme, alpha } from "@mui/material/styles";

const brand = {
    primary: "#6366f1",
    secondary: "#8b5cf6",
    tertiary: "#a78bfa",
    bg: "#05070e",
    bgCard: "#0d1127",
    bgElevated: "#111633",
    bgInput: "#0a0e1e",
    success: "#10b981",
    warning: "#f59e0b",
    danger: "#ef4444",
    info: "#06b6d4",
};

const theme = createTheme({
    palette: {
        mode: "dark",
        primary: {
            main: brand.primary,
            light: brand.tertiary,
            dark: "#4f46e5",
        },
        secondary: {
            main: brand.secondary,
            light: brand.tertiary,
        },
        error: { main: brand.danger },
        warning: { main: brand.warning },
        success: { main: brand.success },
        info: { main: brand.info },
        background: {
            default: brand.bg,
            paper: brand.bgCard,
        },
        text: {
            primary: "#f1f5f9",
            secondary: "#94a3b8",
            disabled: "#475569",
        },
        divider: alpha(brand.primary, 0.12),
    },
    typography: {
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, system-ui, sans-serif",
        h1: { fontWeight: 900, letterSpacing: "-0.03em" },
        h2: { fontWeight: 800, letterSpacing: "-0.02em" },
        h3: { fontWeight: 700, letterSpacing: "-0.01em" },
        h4: { fontWeight: 700 },
        h5: { fontWeight: 600 },
        h6: { fontWeight: 600 },
        button: { textTransform: "none", fontWeight: 600 },
    },
    shape: {
        borderRadius: 12,
    },
    components: {
        MuiCssBaseline: {
            styleOverrides: {
                body: {
                    background: `linear-gradient(135deg, ${brand.bg} 0%, #0b0f1e 40%, #0f082a 100%)`,
                    minHeight: "100vh",
                    "&::-webkit-scrollbar": { width: 6 },
                    "&::-webkit-scrollbar-track": { background: brand.bg },
                    "&::-webkit-scrollbar-thumb": {
                        background: alpha(brand.primary, 0.25),
                        borderRadius: 99,
                    },
                },
            },
        },
        MuiButton: {
            styleOverrides: {
                root: {
                    borderRadius: 10,
                    padding: "10px 22px",
                    fontSize: "0.9rem",
                },
                containedPrimary: {
                    background: `linear-gradient(135deg, ${brand.primary}, ${brand.secondary}, ${brand.tertiary})`,
                    backgroundSize: "200% 200%",
                    boxShadow: `0 0 20px ${alpha(brand.primary, 0.25)}`,
                    transition: "all 0.3s ease",
                    "&:hover": {
                        backgroundPosition: "100% 100%",
                        boxShadow: `0 0 36px ${alpha(brand.primary, 0.4)}`,
                        transform: "translateY(-1px)",
                    },
                },
            },
        },
        MuiPaper: {
            styleOverrides: {
                root: {
                    backgroundImage: "none",
                    border: `1px solid ${alpha(brand.primary, 0.1)}`,
                },
            },
        },
        MuiCard: {
            styleOverrides: {
                root: {
                    background: brand.bgCard,
                    border: `1px solid ${alpha(brand.primary, 0.1)}`,
                    transition: "all 0.25s ease",
                    "&:hover": {
                        borderColor: alpha(brand.primary, 0.25),
                        boxShadow: `0 8px 32px ${alpha("#000", 0.4)}`,
                    },
                },
            },
        },
        MuiTextField: {
            styleOverrides: {
                root: {
                    "& .MuiOutlinedInput-root": {
                        background: brand.bgInput,
                        "& fieldset": {
                            borderColor: alpha(brand.primary, 0.15),
                        },
                        "&:hover fieldset": {
                            borderColor: alpha(brand.primary, 0.3),
                        },
                        "&.Mui-focused fieldset": {
                            borderColor: brand.primary,
                            boxShadow: `0 0 0 3px ${alpha(brand.primary, 0.15)}`,
                        },
                    },
                },
            },
        },
        MuiAppBar: {
            styleOverrides: {
                root: {
                    background: alpha(brand.bg, 0.85),
                    backdropFilter: "blur(20px)",
                    borderBottom: `1px solid ${alpha(brand.primary, 0.08)}`,
                    boxShadow: "none",
                },
            },
        },
        MuiDrawer: {
            styleOverrides: {
                paper: {
                    background: "#0a0e1c",
                    borderRight: `1px solid ${alpha(brand.primary, 0.1)}`,
                },
            },
        },
        MuiDialog: {
            styleOverrides: {
                paper: {
                    background: brand.bgElevated,
                    border: `1px solid ${alpha(brand.primary, 0.15)}`,
                },
            },
        },
        MuiChip: {
            styleOverrides: {
                root: {
                    fontWeight: 500,
                },
            },
        },
        MuiLinearProgress: {
            styleOverrides: {
                root: {
                    borderRadius: 99,
                    height: 6,
                    backgroundColor: alpha(brand.primary, 0.1),
                },
            },
        },
        MuiTooltip: {
            styleOverrides: {
                tooltip: {
                    background: brand.bgElevated,
                    border: `1px solid ${alpha(brand.primary, 0.15)}`,
                    fontSize: "0.8rem",
                },
            },
        },
    },
});

export default theme;
