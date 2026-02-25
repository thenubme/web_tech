import { useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import Container from "@mui/material/Container";
import Typography from "@mui/material/Typography";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Stack from "@mui/material/Stack";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import Box from "@mui/material/Box";
import Switch from "@mui/material/Switch";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import Snackbar from "@mui/material/Snackbar";
import Alert from "@mui/material/Alert";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import PersonIcon from "@mui/icons-material/Person";
import ShieldIcon from "@mui/icons-material/Shield";
import LockIcon from "@mui/icons-material/Lock";
import LogoutIcon from "@mui/icons-material/Logout";
import DeleteIcon from "@mui/icons-material/Delete";
import PaletteIcon from "@mui/icons-material/Palette";
import AdminPanelSettingsIcon from "@mui/icons-material/AdminPanelSettings";

export default function Settings() {
    const { user, userProfile, isAdmin, logout } = useAuth();
    const navigate = useNavigate();
    const [deleteDialog, setDeleteDialog] = useState(false);
    const [toast, setToast] = useState<{ open: boolean; msg: string } | null>(null);

    async function handleLogout() {
        await logout();
        navigate("/");
    }

    const sections = [
        {
            title: "Account",
            icon: <PersonIcon sx={{ color: "primary.light" }} />,
            rows: [
                { label: "Display Name", value: user?.displayName || "Not set" },
                { label: "Email Address", value: user?.email || "Unknown" },
                {
                    label: "Account Created",
                    value: user?.metadata.creationTime
                        ? new Date(user.metadata.creationTime).toLocaleDateString("en-US", {
                            year: "numeric",
                            month: "long",
                            day: "numeric",
                        })
                        : "Unknown",
                },
                {
                    label: "Account Type",
                    value: isAdmin ? "Administrator" : "Standard User",
                    chip: isAdmin
                        ? { label: "Admin", color: "warning" as const }
                        : { label: "User", color: "primary" as const },
                },
            ],
        },
        {
            title: "Security",
            icon: <ShieldIcon sx={{ color: "primary.light" }} />,
            rows: [
                {
                    label: "Encryption Standard",
                    value: "AES-256-GCM with 600,000 PBKDF2 iterations",
                    chip: { label: "Active", color: "success" as const },
                },
                {
                    label: "Zero-Knowledge Architecture",
                    value: "All data encrypted client-side before storage. Your master password never leaves your device.",
                    chip: { label: "Enabled", color: "success" as const },
                },
                {
                    label: "Last Sign In",
                    value: user?.metadata.lastSignInTime
                        ? new Date(user.metadata.lastSignInTime).toLocaleString()
                        : "Unknown",
                },
                {
                    label: "Auth Provider",
                    value: user?.providerData?.[0]?.providerId === "google.com" ? "Google" : "Email & Password",
                },
            ],
        },
    ];

    return (
        <Container maxWidth="sm" sx={{ pt: 14, pb: 10 }}>
            <Box mb={6}>
                <Typography variant="h4" fontWeight={800} mb={1}>
                    Settings
                </Typography>
                <Typography variant="body1" color="text.secondary">
                    Manage your account, security, and preferences
                </Typography>
            </Box>

            {/* Info Sections */}
            {sections.map((section) => (
                <Card key={section.title} sx={{ mb: 3 }}>
                    <CardContent sx={{ p: 4 }}>
                        <Stack direction="row" alignItems="center" spacing={1.5} mb={2.5}>
                            {section.icon}
                            <Typography variant="h6" fontWeight={700}>
                                {section.title}
                            </Typography>
                        </Stack>

                        {section.rows.map((row, i) => (
                            <Box key={i}>
                                <Stack
                                    direction="row"
                                    alignItems="center"
                                    justifyContent="space-between"
                                    sx={{ py: 2 }}
                                    flexWrap="wrap"
                                    gap={1}
                                >
                                    <Box sx={{ flex: 1, minWidth: 0 }}>
                                        <Typography variant="body2" fontWeight={600}>
                                            {row.label}
                                        </Typography>
                                        <Typography variant="caption" color="text.secondary" sx={{ wordBreak: "break-word" }}>
                                            {row.value}
                                        </Typography>
                                    </Box>
                                    {"chip" in row && row.chip && (
                                        <Chip
                                            label={row.chip.label}
                                            size="small"
                                            color={row.chip.color}
                                            variant="outlined"
                                            sx={{ fontWeight: 600, fontSize: "0.72rem" }}
                                        />
                                    )}
                                </Stack>
                                {i < section.rows.length - 1 && <Divider />}
                            </Box>
                        ))}
                    </CardContent>
                </Card>
            ))}

            {/* Preferences */}
            <Card sx={{ mb: 3 }}>
                <CardContent sx={{ p: 4 }}>
                    <Stack direction="row" alignItems="center" spacing={1.5} mb={2.5}>
                        <PaletteIcon sx={{ color: "primary.light" }} />
                        <Typography variant="h6" fontWeight={700}>
                            Preferences
                        </Typography>
                    </Stack>

                    {[
                        { label: "Auto-lock vault", desc: "Lock vault after 15 minutes of inactivity", checked: true },
                        { label: "Browser notifications", desc: "Get notified about security alerts", checked: false },
                        { label: "Clipboard auto-clear", desc: "Clear clipboard 30 seconds after copying", checked: true },
                    ].map((pref, i) => (
                        <Box key={i}>
                            <Stack
                                direction="row"
                                alignItems="center"
                                justifyContent="space-between"
                                sx={{ py: 1.5 }}
                            >
                                <Box>
                                    <Typography variant="body2" fontWeight={600}>
                                        {pref.label}
                                    </Typography>
                                    <Typography variant="caption" color="text.secondary">
                                        {pref.desc}
                                    </Typography>
                                </Box>
                                <Switch defaultChecked={pref.checked} color="primary" />
                            </Stack>
                            {i < 2 && <Divider />}
                        </Box>
                    ))}
                </CardContent>
            </Card>

            {/* Actions */}
            <Card sx={{ mb: 3 }}>
                <CardContent sx={{ p: 4 }}>
                    <Stack direction="row" alignItems="center" spacing={1.5} mb={2.5}>
                        <LockIcon sx={{ color: "primary.light" }} />
                        <Typography variant="h6" fontWeight={700}>
                            Actions
                        </Typography>
                    </Stack>

                    {/* Admin Panel */}
                    {isAdmin && (
                        <>
                            <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ py: 2 }}>
                                <Box>
                                    <Typography variant="body2" fontWeight={600}>
                                        Admin Panel
                                    </Typography>
                                    <Typography variant="caption" color="text.secondary">
                                        Manage users and system settings
                                    </Typography>
                                </Box>
                                <Button
                                    variant="outlined"
                                    size="small"
                                    color="warning"
                                    startIcon={<AdminPanelSettingsIcon />}
                                    onClick={() => navigate("/admin")}
                                >
                                    Open
                                </Button>
                            </Stack>
                            <Divider />
                        </>
                    )}

                    {/* Sign Out */}
                    <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ py: 2 }}>
                        <Box>
                            <Typography variant="body2" fontWeight={600}>
                                Sign Out
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                                Sign out and lock your vault
                            </Typography>
                        </Box>
                        <Button variant="outlined" size="small" startIcon={<LogoutIcon />} onClick={handleLogout}>
                            Sign Out
                        </Button>
                    </Stack>

                    <Divider />

                    {/* Delete Account */}
                    <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ py: 2 }}>
                        <Box>
                            <Typography variant="body2" fontWeight={600} color="error.main">
                                Delete Account
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                                Permanently delete your account and all vault data
                            </Typography>
                        </Box>
                        <Button
                            variant="outlined"
                            color="error"
                            size="small"
                            startIcon={<DeleteIcon />}
                            onClick={() => setDeleteDialog(true)}
                        >
                            Delete
                        </Button>
                    </Stack>
                </CardContent>
            </Card>

            {/* Delete Confirmation Dialog */}
            <Dialog open={deleteDialog} onClose={() => setDeleteDialog(false)}>
                <DialogTitle>Delete Account?</DialogTitle>
                <DialogContent>
                    <Typography>
                        This will permanently delete your account, all saved credentials, and all vault data.
                        This action cannot be undone.
                    </Typography>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setDeleteDialog(false)}>Cancel</Button>
                    <Button variant="contained" color="error" disabled>
                        Delete Permanently
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Toast */}
            <Snackbar
                open={!!toast?.open}
                autoHideDuration={3000}
                onClose={() => setToast(null)}
                anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
            >
                <Alert severity="info" onClose={() => setToast(null)}>
                    {toast?.msg}
                </Alert>
            </Snackbar>
        </Container>
    );
}
