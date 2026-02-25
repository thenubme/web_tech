import { useState, useCallback } from "react";
import { useVault, type VaultItem } from "../contexts/VaultContext";
import { generatePassword, analyzePasswordStrength } from "../lib/crypto";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import TextField from "@mui/material/TextField";
import InputAdornment from "@mui/material/InputAdornment";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Grid from "@mui/material/Grid";
import Chip from "@mui/material/Chip";
import Drawer from "@mui/material/Drawer";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import Snackbar from "@mui/material/Snackbar";
import Alert from "@mui/material/Alert";
import CircularProgress from "@mui/material/CircularProgress";
import Tooltip from "@mui/material/Tooltip";
import Select from "@mui/material/Select";
import MenuItem from "@mui/material/MenuItem";
import FormControl from "@mui/material/FormControl";
import InputLabel from "@mui/material/InputLabel";
import LinearProgress from "@mui/material/LinearProgress";
import Divider from "@mui/material/Divider";
import Avatar from "@mui/material/Avatar";
import Stack from "@mui/material/Stack";
import Badge from "@mui/material/Badge";
import { alpha } from "@mui/material/styles";
import SearchIcon from "@mui/icons-material/Search";
import AddIcon from "@mui/icons-material/Add";
import LockIcon from "@mui/icons-material/Lock";
import LanguageIcon from "@mui/icons-material/Language";
import DescriptionIcon from "@mui/icons-material/Description";
import StarIcon from "@mui/icons-material/Star";
import AppsIcon from "@mui/icons-material/Apps";
import VisibilityIcon from "@mui/icons-material/Visibility";
import VisibilityOffIcon from "@mui/icons-material/VisibilityOff";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import DeleteIcon from "@mui/icons-material/Delete";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import CloseIcon from "@mui/icons-material/Close";
import ShieldIcon from "@mui/icons-material/Shield";
import AutorenewIcon from "@mui/icons-material/Autorenew";

const DRAWER_WIDTH = 260;

const categories = [
    { id: "all", label: "All Items", icon: <AppsIcon /> },
    { id: "favorites", label: "Favorites", icon: <StarIcon /> },
    { id: "login", label: "Logins", icon: <LanguageIcon /> },
    { id: "notes", label: "Secure Notes", icon: <DescriptionIcon /> },
    { id: "other", label: "Other", icon: <LockIcon /> },
];

export default function Dashboard() {
    const {
        items,
        loading,
        addItem,
        deleteItem,
        getDecryptedPassword,
        isUnlocked,
        needsSetup,
        setupMasterPassword,
        unlockVault,

    } = useVault();

    const [searchQuery, setSearchQuery] = useState("");
    const [activeCategory, setActiveCategory] = useState("all");
    const [showAddModal, setShowAddModal] = useState(false);
    const [revealedPasswords, setRevealedPasswords] = useState<Record<string, string>>({});
    const [toast, setToast] = useState<{ open: boolean; msg: string; severity: "success" | "error" }>({
        open: false,
        msg: "",
        severity: "success",
    });

    // Master password lock screen state
    const [masterPwInput, setMasterPwInput] = useState("");
    const [masterPwConfirm, setMasterPwConfirm] = useState("");
    const [masterPwError, setMasterPwError] = useState("");
    const [masterPwLoading, setMasterPwLoading] = useState(false);

    const showToast = useCallback((msg: string, severity: "success" | "error" = "success") => {
        setToast({ open: true, msg, severity });
    }, []);

    async function handleRevealPassword(item: VaultItem) {
        if (revealedPasswords[item.id]) {
            setRevealedPasswords((prev) => {
                const next = { ...prev };
                delete next[item.id];
                return next;
            });
        } else {
            const decrypted = await getDecryptedPassword(item.password);
            setRevealedPasswords((prev) => ({ ...prev, [item.id]: decrypted }));
        }
    }

    async function handleCopyPassword(item: VaultItem) {
        const decrypted = await getDecryptedPassword(item.password);
        await navigator.clipboard.writeText(decrypted);
        showToast("Password copied to clipboard!");
    }

    async function handleDeleteItem(id: string) {
        if (confirm("Are you sure you want to delete this credential?")) {
            await deleteItem(id);
            showToast("Credential deleted.");
        }
    }

    const filteredItems = items.filter((item) => {
        const matchesSearch =
            item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            item.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
            item.url.toLowerCase().includes(searchQuery.toLowerCase());

        if (activeCategory === "all") return matchesSearch;
        if (activeCategory === "favorites") return matchesSearch && item.favorite;
        return matchesSearch && item.category === activeCategory;
    });

    const categoryCount = (id: string) => {
        if (id === "all") return items.length;
        if (id === "favorites") return items.filter((i) => i.favorite).length;
        return items.filter((i) => i.category === id).length;
    };

    // ── Vault lock screen ──────────────────────────────────────────────
    if (!isUnlocked) {
        return (
            <Box sx={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", px: 3 }}>
                <Card sx={{ width: "100%", maxWidth: 440 }} className="animate-fade-in">
                    <CardContent sx={{ p: { xs: 3, sm: 5 } }}>
                        {needsSetup ? (
                            /* ── Set up master password (first time) ── */
                            <Box
                                component="form"
                                onSubmit={async (e: React.FormEvent) => {
                                    e.preventDefault();
                                    if (masterPwInput.length < 8) {
                                        setMasterPwError("Master password must be at least 8 characters.");
                                        return;
                                    }
                                    if (masterPwInput !== masterPwConfirm) {
                                        setMasterPwError("Passwords do not match.");
                                        return;
                                    }
                                    setMasterPwError("");
                                    setMasterPwLoading(true);
                                    try {
                                        await setupMasterPassword(masterPwInput);
                                    } catch (err: unknown) {
                                        const msg = err instanceof Error ? err.message : String(err);
                                        setMasterPwError(`Failed to set master password: ${msg}`);
                                    } finally {
                                        setMasterPwLoading(false);
                                    }
                                }}
                            >
                                <Box textAlign="center" mb={4}>
                                    <ShieldIcon sx={{ fontSize: 48, color: "primary.light", mb: 2 }} />
                                    <Typography variant="h5" fontWeight={800} mb={1}>
                                        Set Master Password
                                    </Typography>
                                    <Typography variant="body2" color="text.secondary">
                                        This password encrypts your vault. If you forget it, your data cannot be recovered.
                                    </Typography>
                                </Box>
                                {masterPwError && <Alert severity="error" sx={{ mb: 2 }}>{masterPwError}</Alert>}
                                <TextField
                                    label="Master Password"
                                    type="password"
                                    fullWidth
                                    required
                                    value={masterPwInput}
                                    onChange={(e) => setMasterPwInput(e.target.value)}
                                    autoFocus
                                    sx={{ mb: 2 }}
                                />
                                <TextField
                                    label="Confirm Master Password"
                                    type="password"
                                    fullWidth
                                    required
                                    value={masterPwConfirm}
                                    onChange={(e) => setMasterPwConfirm(e.target.value)}
                                    error={masterPwConfirm.length > 0 && masterPwInput !== masterPwConfirm}
                                    helperText={masterPwConfirm.length > 0 && masterPwInput !== masterPwConfirm ? "Passwords do not match" : ""}
                                    sx={{ mb: 3 }}
                                />
                                <Button type="submit" variant="contained" fullWidth size="large" disabled={masterPwLoading}>
                                    {masterPwLoading ? <CircularProgress size={24} color="inherit" /> : "Set Master Password"}
                                </Button>
                            </Box>
                        ) : (
                            /* ── Unlock existing vault ── */
                            <Box
                                component="form"
                                onSubmit={async (e: React.FormEvent) => {
                                    e.preventDefault();
                                    setMasterPwError("");
                                    setMasterPwLoading(true);
                                    try {
                                        const ok = await unlockVault(masterPwInput);
                                        if (!ok) setMasterPwError("Incorrect master password.");
                                    } catch {
                                        setMasterPwError("Failed to unlock vault.");
                                    } finally {
                                        setMasterPwLoading(false);
                                    }
                                }}
                            >
                                <Box textAlign="center" mb={4}>
                                    <LockIcon sx={{ fontSize: 48, color: "primary.light", mb: 2 }} />
                                    <Typography variant="h5" fontWeight={800} mb={1}>
                                        Unlock Vault
                                    </Typography>
                                    <Typography variant="body2" color="text.secondary">
                                        Enter your master password to access your credentials.
                                    </Typography>
                                </Box>
                                {masterPwError && <Alert severity="error" sx={{ mb: 2 }}>{masterPwError}</Alert>}
                                <TextField
                                    label="Master Password"
                                    type="password"
                                    fullWidth
                                    required
                                    value={masterPwInput}
                                    onChange={(e) => setMasterPwInput(e.target.value)}
                                    autoFocus
                                    sx={{ mb: 3 }}
                                />
                                <Button type="submit" variant="contained" fullWidth size="large" disabled={masterPwLoading}>
                                    {masterPwLoading ? <CircularProgress size={24} color="inherit" /> : "Unlock"}
                                </Button>
                            </Box>
                        )}
                    </CardContent>
                </Card>
            </Box>
        );
    }

    return (
        <Box sx={{ display: "flex", minHeight: "100vh", pt: "68px" }}>
            {/* Sidebar */}
            <Drawer
                variant="permanent"
                sx={{
                    width: DRAWER_WIDTH,
                    flexShrink: 0,
                    display: { xs: "none", md: "block" },
                    "& .MuiDrawer-paper": {
                        width: DRAWER_WIDTH,
                        top: "68px",
                        height: "calc(100vh - 68px)",
                        pt: 2,
                    },
                }}
            >
                <Typography
                    variant="overline"
                    sx={{ px: 2, mb: 0.5, color: "text.secondary", fontWeight: 600, letterSpacing: 1.5 }}
                >
                    Categories
                </Typography>
                <List dense>
                    {categories.map((c) => (
                        <ListItemButton
                            key={c.id}
                            selected={activeCategory === c.id}
                            onClick={() => setActiveCategory(c.id)}
                            sx={{
                                mx: 1,
                                borderRadius: 2,
                                mb: 0.3,
                                "&.Mui-selected": {
                                    bgcolor: alpha("#6366f1", 0.12),
                                    color: "primary.light",
                                    "& .MuiListItemIcon-root": { color: "primary.light" },
                                },
                            }}
                        >
                            <ListItemIcon sx={{ minWidth: 36, color: "text.secondary" }}>
                                {c.icon}
                            </ListItemIcon>
                            <ListItemText primary={c.label} primaryTypographyProps={{ fontSize: "0.88rem", fontWeight: 500 }} />
                            <Badge
                                badgeContent={categoryCount(c.id)}
                                color="primary"
                                sx={{
                                    "& .MuiBadge-badge": {
                                        fontSize: "0.7rem",
                                        height: 20,
                                        minWidth: 20,
                                        bgcolor: alpha("#6366f1", 0.2),
                                        color: "primary.light",
                                    },
                                }}
                            />
                        </ListItemButton>
                    ))}
                </List>

                <Divider sx={{ my: 2 }} />

                <Box sx={{ px: 2 }}>
                    <Card sx={{ p: 2, bgcolor: alpha("#6366f1", 0.06), borderColor: alpha("#6366f1", 0.1) }}>
                        <Stack direction="row" alignItems="center" spacing={1} mb={1}>
                            <ShieldIcon sx={{ fontSize: 18, color: "success.main" }} />
                            <Typography variant="body2" fontWeight={600}>
                                Vault Status
                            </Typography>
                        </Stack>
                        <Typography variant="caption" color="text.secondary">
                            {items.length} credential{items.length !== 1 ? "s" : ""} stored securely
                        </Typography>
                    </Card>
                </Box>
            </Drawer>

            {/* Main Content */}
            <Box
                component="main"
                sx={{
                    flexGrow: 1,
                    p: { xs: 2, md: 4 },
                    ml: { xs: 0, md: 0 },
                }}
            >
                {/* Header */}
                <Stack direction="row" alignItems="center" justifyContent="space-between" mb={3} flexWrap="wrap" gap={2}>
                    <Typography variant="h5" fontWeight={800}>
                        {activeCategory === "all"
                            ? "All Credentials"
                            : categories.find((c) => c.id === activeCategory)?.label}
                    </Typography>
                    <Button variant="contained" startIcon={<AddIcon />} onClick={() => setShowAddModal(true)}>
                        Add Credential
                    </Button>
                </Stack>

                {/* Search */}
                <TextField
                    placeholder="Search credentials..."
                    size="small"
                    fullWidth
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    sx={{ mb: 3, maxWidth: 420 }}
                    slotProps={{
                        input: {
                            startAdornment: (
                                <InputAdornment position="start">
                                    <SearchIcon sx={{ color: "text.secondary" }} />
                                </InputAdornment>
                            ),
                        },
                    }}
                />

                {/* Content */}
                {loading ? (
                    <Box textAlign="center" py={10}>
                        <CircularProgress />
                    </Box>
                ) : filteredItems.length === 0 ? (
                    <Box textAlign="center" py={10} className="animate-fade-in">
                        <Box
                            sx={{
                                width: 80,
                                height: 80,
                                mx: "auto",
                                mb: 3,
                                borderRadius: 4,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                bgcolor: alpha("#6366f1", 0.08),
                                color: "primary.light",
                            }}
                        >
                            <LockIcon sx={{ fontSize: 36 }} />
                        </Box>
                        <Typography variant="h6" fontWeight={700} mb={1}>
                            {searchQuery ? "No matching credentials" : "Your vault is empty"}
                        </Typography>
                        <Typography variant="body2" color="text.secondary" mb={3} maxWidth={400} mx="auto">
                            {searchQuery
                                ? "Try a different search term."
                                : "Add your first credential to get started with secure password management."}
                        </Typography>
                        {!searchQuery && (
                            <Button variant="contained" startIcon={<AddIcon />} onClick={() => setShowAddModal(true)}>
                                Add First Credential
                            </Button>
                        )}
                    </Box>
                ) : (
                    <Grid container spacing={2}>
                        {filteredItems.map((item, i) => (
                            <Grid size={{ xs: 12, sm: 6, lg: 4 }} key={item.id}>
                                <Card
                                    className="animate-fade-in"
                                    sx={{
                                        animationDelay: `${i * 0.05}s`,
                                        animationFillMode: "both",
                                        height: "100%",
                                    }}
                                >
                                    <CardContent sx={{ p: 2.5, "&:last-child": { pb: 2.5 } }}>
                                        {/* Card Header */}
                                        <Stack direction="row" alignItems="flex-start" justifyContent="space-between" mb={1.5}>
                                            <Avatar
                                                sx={{
                                                    bgcolor: alpha(
                                                        item.category === "notes" ? "#f59e0b" : "#6366f1", 0.15),
                                                    color:
                                                        item.category === "notes" ? "warning.light" : "primary.light",
                                                    fontWeight: 700,
                                                    width: 42,
                                                    height: 42,
                                                }}
                                            >
                                                {item.category === "notes" ? <DescriptionIcon sx={{ fontSize: 20 }} /> : item.title.charAt(0).toUpperCase()}
                                            </Avatar>
                                            <Stack direction="row" spacing={0.3}>
                                                {item.url && item.category !== "notes" && (
                                                    <Tooltip title="Open website">
                                                        <IconButton
                                                            size="small"
                                                            onClick={() => window.open(item.url.startsWith("http") ? item.url : `https://${item.url}`, "_blank")}
                                                        >
                                                            <OpenInNewIcon sx={{ fontSize: 16 }} />
                                                        </IconButton>
                                                    </Tooltip>
                                                )}
                                                <Tooltip title="Delete">
                                                    <IconButton size="small" onClick={() => handleDeleteItem(item.id)}>
                                                        <DeleteIcon sx={{ fontSize: 16 }} />
                                                    </IconButton>
                                                </Tooltip>
                                            </Stack>
                                        </Stack>

                                        <Typography variant="subtitle1" fontWeight={600} noWrap>
                                            {item.title}
                                        </Typography>

                                        {/* â”€â”€ Login / Other â”€â”€ */}
                                        {(item.category === "login" || item.category === "other") && (
                                            <>
                                                <Typography variant="body2" color="text.secondary" mb={1.5} noWrap>
                                                    {item.username}
                                                </Typography>
                                                <Box
                                                    sx={{
                                                        display: "flex",
                                                        alignItems: "center",
                                                        gap: 1,
                                                        p: 1,
                                                        bgcolor: alpha("#000", 0.3),
                                                        borderRadius: 1.5,
                                                        fontFamily: "'JetBrains Mono', monospace",
                                                        fontSize: "0.82rem",
                                                        color: "text.secondary",
                                                        mb: 1.5,
                                                    }}
                                                >
                                                    <Box sx={{ flexGrow: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                                        {revealedPasswords[item.id] || "â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢"}
                                                    </Box>
                                                    <Tooltip title={revealedPasswords[item.id] ? "Hide" : "Reveal"}>
                                                        <IconButton size="small" onClick={() => handleRevealPassword(item)}>
                                                            {revealedPasswords[item.id] ? <VisibilityOffIcon sx={{ fontSize: 16 }} /> : <VisibilityIcon sx={{ fontSize: 16 }} />}
                                                        </IconButton>
                                                    </Tooltip>
                                                    <Tooltip title="Copy">
                                                        <IconButton size="small" onClick={() => handleCopyPassword(item)}>
                                                            <ContentCopyIcon sx={{ fontSize: 16 }} />
                                                        </IconButton>
                                                    </Tooltip>
                                                </Box>
                                            </>
                                        )}

                                        {/* â”€â”€ Secure Note â”€â”€ */}
                                        {item.category === "notes" && (
                                            <Typography
                                                variant="body2"
                                                color="text.secondary"
                                                mb={1.5}
                                                sx={{
                                                    display: "-webkit-box",
                                                    WebkitLineClamp: 3,
                                                    WebkitBoxOrient: "vertical",
                                                    overflow: "hidden",
                                                    fontStyle: item.notes ? "normal" : "italic",
                                                    minHeight: 60,
                                                }}
                                            >
                                                {item.notes || "No content"}
                                            </Typography>
                                        )}

                                        {/* Footer */}
                                        <Stack direction="row" alignItems="center" justifyContent="space-between">
                                            <Chip
                                                label={
                                                    item.category === "login" ? "Login" :
                                                    item.category === "notes" ? "Secure Note" :
                                                    item.category === "other" ? "Other" :
                                                    item.category
                                                }
                                                size="small"
                                                sx={{
                                                    bgcolor: alpha("#6366f1", 0.1),
                                                    color: "primary.light",
                                                    fontWeight: 500,
                                                    fontSize: "0.72rem",
                                                    height: 24,
                                                }}
                                            />
                                            <Typography variant="caption" color="text.secondary">
                                                {new Date(item.updatedAt).toLocaleDateString()}
                                            </Typography>
                                        </Stack>
                                    </CardContent>
                                </Card>
                            </Grid>
                        ))}
                    </Grid>
                )}
            </Box>

            {/* Add Modal */}
            {showAddModal && (
                <AddCredentialDialog
                    open={showAddModal}
                    onClose={() => setShowAddModal(false)}
                    onAdd={async (data) => {
                        await addItem(data);
                        setShowAddModal(false);
                        showToast("Credential added successfully!");
                    }}
                />
            )}

            {/* Toast */}
            <Snackbar
                open={toast.open}
                autoHideDuration={3000}
                onClose={() => setToast({ ...toast, open: false })}
                anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
            >
                <Alert severity={toast.severity} onClose={() => setToast({ ...toast, open: false })}>
                    {toast.msg}
                </Alert>
            </Snackbar>
        </Box>
    );
}

/* ========== ADD CREDENTIAL DIALOG ========== */
function AddCredentialDialog({
    open,
    onClose,
    onAdd,
}: {
    open: boolean;
    onClose: () => void;
    onAdd: (data: Omit<VaultItem, "id" | "createdAt" | "updatedAt">) => Promise<void>;
}) {
    const [category, setCategory] = useState<"login" | "notes" | "other">("login");
    const [title, setTitle] = useState("");
    const [notes, setNotes] = useState("");
    const [loading, setLoading] = useState(false);
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [url, setUrl] = useState("");
    const [showPw, setShowPw] = useState(false);

    const strength = analyzePasswordStrength(password);

    function handleGenerate() {
        const pw = generatePassword({ length: 20, uppercase: true, lowercase: true, numbers: true, symbols: true, excludeAmbiguous: true });
        setPassword(pw);
        setShowPw(true);
    }

    function handleClose() {
        setTitle(""); setNotes(""); setUsername(""); setPassword(""); setUrl("");
        setCategory("login"); setShowPw(false);
        onClose();
    }

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setLoading(true);
        try {
            const base = { title, notes, category, favorite: false };
            if (category === "notes") {
                await onAdd({ ...base, username: "", password: "", url: "" });
            } else {
                await onAdd({ ...base, username, password, url });
            }
            handleClose();
        } finally {
            setLoading(false);
        }
    }

    const categoryTabs = [
        { id: "login" as const, label: "Login", icon: <LanguageIcon sx={{ fontSize: 17 }} /> },
        { id: "notes" as const, label: "Secure Note", icon: <DescriptionIcon sx={{ fontSize: 17 }} /> },
        { id: "other" as const, label: "Other", icon: <LockIcon sx={{ fontSize: 17 }} /> },
    ];

    return (
        <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
            <DialogTitle sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", pb: 1 }}>
                <Box component="span" fontWeight={700}>Add Item</Box>
                <IconButton onClick={handleClose} size="small"><CloseIcon /></IconButton>
            </DialogTitle>

            <Box component="form" onSubmit={handleSubmit}>
                <DialogContent sx={{ pt: 0 }}>
                    {/* Category Tabs */}
                    <Stack direction="row" spacing={1} mb={3} useFlexGap flexWrap="wrap">
                        {categoryTabs.map((tab) => (
                            <Button
                                key={tab.id}
                                size="small"
                                variant={category === tab.id ? "contained" : "outlined"}
                                startIcon={tab.icon}
                                onClick={() => setCategory(tab.id)}
                                sx={{
                                    flex: "1 1 auto",
                                    fontWeight: category === tab.id ? 700 : 400,
                                    borderColor: "rgba(99,102,241,0.25)",
                                    ...(category !== tab.id && { color: "text.secondary" }),
                                }}
                            >
                                {tab.label}
                            </Button>
                        ))}
                    </Stack>

                    <Stack spacing={2.5}>
                        {/* Title â€” always shown */}
                        <TextField
                            label="Title"
                            placeholder={
                                category === "login" ? "e.g. Gmail, GitHub, Netflix" :

                                category === "notes" ? "e.g. WiFi Password, Recovery Codes" :
                                "e.g. SSH Key, API Token"
                            }
                            fullWidth required
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                        />

                        {/* â”€â”€â”€ LOGIN â”€â”€â”€ */}
                        {category === "login" && (<>
                            <TextField label="Username / Email" placeholder="you@example.com" fullWidth required value={username} onChange={(e) => setUsername(e.target.value)} />
                            <Box>
                                <TextField
                                    label="Password" type={showPw ? "text" : "password"}
                                    fullWidth required value={password} onChange={(e) => setPassword(e.target.value)}
                                    slotProps={{ input: { endAdornment: (
                                        <InputAdornment position="end">
                                            <IconButton size="small" onClick={() => setShowPw(!showPw)}>
                                                {showPw ? <VisibilityOffIcon /> : <VisibilityIcon />}
                                            </IconButton>
                                        </InputAdornment>
                                    )}}}
                                />
                                <Button size="small" startIcon={<AutorenewIcon />} onClick={handleGenerate} sx={{ mt: 0.5, color: "primary.light" }}>
                                    Generate Strong Password
                                </Button>
                                {password && (
                                    <Box mt={0.5}>
                                        <LinearProgress variant="determinate" value={(strength.score / 4) * 100} sx={{ mb: 0.5, "& .MuiLinearProgress-bar": { bgcolor: strength.color } }} />
                                        <Typography variant="caption" sx={{ color: strength.color, fontWeight: 600 }}>{strength.label}</Typography>
                                    </Box>
                                )}
                            </Box>
                            <TextField label="Website URL" placeholder="https://example.com" fullWidth value={url} onChange={(e) => setUrl(e.target.value)} />
                            <TextField label="Notes" placeholder="Optional notes..." multiline rows={2} fullWidth value={notes} onChange={(e) => setNotes(e.target.value)} />
                        </>)}

                        {/* â”€â”€â”€ SECURE NOTE â”€â”€â”€ */}
                        {category === "notes" && (
                            <TextField
                                label="Note Content"
                                placeholder="Store any sensitive text â€” WiFi passwords, recovery codes, passport details..."
                                multiline rows={7} fullWidth required value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                            />
                        )}

                        {/* â”€â”€â”€ OTHER â”€â”€â”€ */}
                        {category === "other" && (<>
                            <TextField label="Identifier / ID" placeholder="Username, account ID, key name..." fullWidth value={username} onChange={(e) => setUsername(e.target.value)} />
                            <Box>
                                <TextField
                                    label="Secret / Password" type={showPw ? "text" : "password"}
                                    placeholder="API key, secret token, password..." fullWidth value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    slotProps={{ input: { endAdornment: (
                                        <InputAdornment position="end">
                                            <IconButton size="small" onClick={() => setShowPw(!showPw)}>
                                                {showPw ? <VisibilityOffIcon /> : <VisibilityIcon />}
                                            </IconButton>
                                        </InputAdornment>
                                    )}}}
                                />
                                <Button size="small" startIcon={<AutorenewIcon />} onClick={handleGenerate} sx={{ mt: 0.5, color: "primary.light" }}>
                                    Generate Strong Secret
                                </Button>
                            </Box>
                            <TextField label="Website / Link" placeholder="https://example.com" fullWidth value={url} onChange={(e) => setUrl(e.target.value)} />
                            <TextField label="Notes" placeholder="Optional notes..." multiline rows={2} fullWidth value={notes} onChange={(e) => setNotes(e.target.value)} />
                        </>)}
                    </Stack>
                </DialogContent>

                <DialogActions sx={{ px: 3, pb: 3 }}>
                    <Button onClick={handleClose} color="inherit">Cancel</Button>
                    <Button type="submit" variant="contained" disabled={loading}>
                        {loading ? <CircularProgress size={22} color="inherit" /> : "Save"}
                    </Button>
                </DialogActions>
            </Box>
        </Dialog>
    );
}
