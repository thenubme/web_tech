import { useState, useEffect } from "react";
import { collection, getDocs, doc, updateDoc, deleteDoc, query, orderBy, where } from "firebase/firestore";
import { db } from "../lib/firebase";
import { useAuth } from "../contexts/AuthContext";
import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import Typography from "@mui/material/Typography";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Grid from "@mui/material/Grid";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Paper from "@mui/material/Paper";
import TextField from "@mui/material/TextField";
import InputAdornment from "@mui/material/InputAdornment";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import Stack from "@mui/material/Stack";
import Avatar from "@mui/material/Avatar";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import Button from "@mui/material/Button";
import Snackbar from "@mui/material/Snackbar";
import Alert from "@mui/material/Alert";
import CircularProgress from "@mui/material/CircularProgress";
import Divider from "@mui/material/Divider";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import { alpha } from "@mui/material/styles";
import SearchIcon from "@mui/icons-material/Search";
import PeopleIcon from "@mui/icons-material/People";
import StorageIcon from "@mui/icons-material/Storage";
import ShieldIcon from "@mui/icons-material/Shield";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import DeleteIcon from "@mui/icons-material/Delete";
import AdminPanelSettingsIcon from "@mui/icons-material/AdminPanelSettings";
import PersonIcon from "@mui/icons-material/Person";
import VisibilityIcon from "@mui/icons-material/Visibility";
import CloseIcon from "@mui/icons-material/Close";
import LockIcon from "@mui/icons-material/Lock";
import CalendarTodayIcon from "@mui/icons-material/CalendarToday";
import EmailIcon from "@mui/icons-material/Email";

interface UserRecord {
    uid: string;
    email: string;
    displayName: string;
    role: string;
    createdAt: string;
    lastLogin: string;
}

interface VaultStats {
    totalItems: number;
    itemsByUser: Record<string, number>;
}

export default function Admin() {
    const { user } = useAuth();
    const [tab, setTab] = useState(0);
    const [users, setUsers] = useState<UserRecord[]>([]);
    const [vaultStats, setVaultStats] = useState<VaultStats>({ totalItems: 0, itemsByUser: {} });
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedUser, setSelectedUser] = useState<UserRecord | null>(null);
    const [deleteDialog, setDeleteDialog] = useState<UserRecord | null>(null);
    const [toast, setToast] = useState<{ open: boolean; msg: string; severity: "success" | "error" }>({
        open: false,
        msg: "",
        severity: "success",
    });

    useEffect(() => {
        fetchData();
    }, []);

    async function fetchData() {
        setLoading(true);
        try {
            // Fetch all users
            const usersQuery = query(collection(db, "users"), orderBy("createdAt", "desc"));
            const usersSnap = await getDocs(usersQuery);
            const userList: UserRecord[] = [];
            usersSnap.forEach((d) => {
                userList.push({ uid: d.id, ...d.data() } as UserRecord);
            });
            setUsers(userList);

            // Fetch vault stats — only userId and count, encrypted fields are NOT decryptable by admin
            const vaultSnap = await getDocs(collection(db, "vault"));
            const itemsByUser: Record<string, number> = {};
            let total = 0;
            vaultSnap.forEach((d) => {
                const data = d.data();
                total++;
                // Only access userId for counting — all other fields are encrypted
                // with user's master password and cannot be decrypted by admin
                itemsByUser[data.userId] = (itemsByUser[data.userId] || 0) + 1;
            });
            setVaultStats({ totalItems: total, itemsByUser });
        } catch (err) {
            console.error("Error fetching admin data:", err);
            setToast({ open: true, msg: "Failed to load data", severity: "error" });
        } finally {
            setLoading(false);
        }
    }

    async function handleToggleRole(u: UserRecord) {
        if (u.uid === user?.uid) {
            setToast({ open: true, msg: "You cannot change your own role", severity: "error" });
            return;
        }
        const newRole = u.role === "admin" ? "user" : "admin";
        try {
            await updateDoc(doc(db, "users", u.uid), { role: newRole });
            setUsers((prev) => prev.map((x) => (x.uid === u.uid ? { ...x, role: newRole } : x)));
            setToast({ open: true, msg: `${u.displayName || u.email} is now ${newRole}`, severity: "success" });
        } catch {
            setToast({ open: true, msg: "Failed to update role", severity: "error" });
        }
    }

    async function handleDeleteUser(u: UserRecord) {
        try {
            // Delete user's vault items (Firestore rules allow admin reads)
            // NOTE: Admin can delete docs but CANNOT decrypt vault content
            // — each user's data is encrypted with their own master password.
            const vaultQ = query(collection(db, "vault"), where("userId", "==", u.uid));
            const vaultSnap = await getDocs(vaultQ);
            for (const d of vaultSnap.docs) {
                await deleteDoc(d.ref);
            }
            // Delete user record
            await deleteDoc(doc(db, "users", u.uid));
            setUsers((prev) => prev.filter((x) => x.uid !== u.uid));
            setDeleteDialog(null);
            setSelectedUser(null);
            setToast({ open: true, msg: `Deleted user ${u.displayName || u.email}`, severity: "success" });
            fetchData(); // Refresh stats
        } catch {
            setToast({ open: true, msg: "Failed to delete user", severity: "error" });
        }
    }

    const filteredUsers = users.filter(
        (u) =>
            u.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            u.displayName?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const stats = [
        {
            label: "Total Users",
            value: users.length,
            icon: <PeopleIcon sx={{ fontSize: 28 }} />,
            color: "#6366f1",
        },
        {
            label: "Admin Users",
            value: users.filter((u) => u.role === "admin").length,
            icon: <ShieldIcon sx={{ fontSize: 28 }} />,
            color: "#f59e0b",
        },
        {
            label: "Vault Items",
            value: vaultStats.totalItems,
            icon: <StorageIcon sx={{ fontSize: 28 }} />,
            color: "#10b981",
        },
        {
            label: "Active Today",
            value: users.filter((u) => {
                if (!u.lastLogin) return false;
                const d = new Date(u.lastLogin);
                const now = new Date();
                return d.toDateString() === now.toDateString();
            }).length,
            icon: <TrendingUpIcon sx={{ fontSize: 28 }} />,
            color: "#06b6d4",
        },
    ];

    if (loading) {
        return (
            <Box sx={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <CircularProgress />
            </Box>
        );
    }

    return (
        <Container maxWidth="lg" sx={{ pt: 12, pb: 8 }}>
            {/* Header */}
            <Box mb={4}>
                <Stack direction="row" alignItems="center" spacing={1.5} mb={1}>
                    <AdminPanelSettingsIcon sx={{ fontSize: 32, color: "primary.light" }} />
                    <Typography variant="h4" fontWeight={800}>
                        Admin Panel
                    </Typography>
                </Stack>
                <Typography variant="body1" color="text.secondary">
                    Manage users, monitor vault activity, and oversee system health
                </Typography>
            </Box>

            {/* Stats Cards */}
            <Grid container spacing={2.5} mb={4}>
                {stats.map((s) => (
                    <Grid size={{ xs: 6, md: 3 }} key={s.label}>
                        <Card sx={{ height: "100%" }}>
                            <CardContent sx={{ p: 2.5 }}>
                                <Stack direction="row" alignItems="center" justifyContent="space-between">
                                    <Box>
                                        <Typography variant="caption" color="text.secondary" fontWeight={500}>
                                            {s.label}
                                        </Typography>
                                        <Typography variant="h4" fontWeight={800} sx={{ color: s.color }}>
                                            {s.value}
                                        </Typography>
                                    </Box>
                                    <Box
                                        sx={{
                                            width: 50,
                                            height: 50,
                                            borderRadius: 2.5,
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "center",
                                            bgcolor: alpha(s.color, 0.1),
                                            color: s.color,
                                        }}
                                    >
                                        {s.icon}
                                    </Box>
                                </Stack>
                            </CardContent>
                        </Card>
                    </Grid>
                ))}
            </Grid>

            {/* Tabs */}
            <Card sx={{ mb: 0.5 }}>
                <Tabs
                    value={tab}
                    onChange={(_, v) => setTab(v)}
                    sx={{
                        px: 2,
                        "& .MuiTab-root": { fontWeight: 600, textTransform: "none" },
                    }}
                >
                    <Tab label="All Users" icon={<PeopleIcon />} iconPosition="start" />
                    <Tab label="Admins" icon={<ShieldIcon />} iconPosition="start" />
                    <Tab label="System Info" icon={<StorageIcon />} iconPosition="start" />
                </Tabs>
            </Card>

            {/* Tab Content */}
            {(tab === 0 || tab === 1) && (
                <Card>
                    <CardContent sx={{ p: 3 }}>
                        <TextField
                            placeholder="Search users by name or email..."
                            size="small"
                            fullWidth
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            sx={{ mb: 2.5, maxWidth: 400 }}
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

                        <TableContainer component={Paper} sx={{ bgcolor: "transparent", boxShadow: "none" }}>
                            <Table>
                                <TableHead>
                                    <TableRow>
                                        <TableCell sx={{ fontWeight: 700, color: "text.secondary" }}>User</TableCell>
                                        <TableCell sx={{ fontWeight: 700, color: "text.secondary" }}>Role</TableCell>
                                        <TableCell sx={{ fontWeight: 700, color: "text.secondary" }}>Vault Items</TableCell>
                                        <TableCell sx={{ fontWeight: 700, color: "text.secondary" }}>Joined</TableCell>
                                        <TableCell sx={{ fontWeight: 700, color: "text.secondary" }}>Last Login</TableCell>
                                        <TableCell sx={{ fontWeight: 700, color: "text.secondary" }} align="right">Actions</TableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {(tab === 1 ? filteredUsers.filter((u) => u.role === "admin") : filteredUsers).map(
                                        (u) => (
                                            <TableRow
                                                key={u.uid}
                                                hover
                                                sx={{ "&:last-child td": { borderBottom: 0 }, cursor: "pointer" }}
                                                onClick={() => setSelectedUser(u)}
                                            >
                                                <TableCell>
                                                    <Stack direction="row" alignItems="center" spacing={1.5}>
                                                        <Avatar
                                                            sx={{
                                                                width: 36,
                                                                height: 36,
                                                                bgcolor: u.role === "admin" ? alpha("#f59e0b", 0.15) : alpha("#6366f1", 0.15),
                                                                color: u.role === "admin" ? "#f59e0b" : "primary.light",
                                                                fontSize: "0.85rem",
                                                                fontWeight: 700,
                                                            }}
                                                        >
                                                            {(u.displayName || u.email || "?").charAt(0).toUpperCase()}
                                                        </Avatar>
                                                        <Box>
                                                            <Typography variant="body2" fontWeight={600}>
                                                                {u.displayName || "No name"}
                                                            </Typography>
                                                            <Typography variant="caption" color="text.secondary">
                                                                {u.email}
                                                            </Typography>
                                                        </Box>
                                                    </Stack>
                                                </TableCell>
                                                <TableCell>
                                                    <Chip
                                                        label={u.role || "user"}
                                                        size="small"
                                                        color={u.role === "admin" ? "warning" : "default"}
                                                        variant="outlined"
                                                        sx={{ fontWeight: 600, fontSize: "0.72rem", textTransform: "capitalize" }}
                                                    />
                                                </TableCell>
                                                <TableCell>
                                                    <Typography variant="body2" fontWeight={500}>
                                                        {vaultStats.itemsByUser[u.uid] || 0}
                                                    </Typography>
                                                </TableCell>
                                                <TableCell>
                                                    <Typography variant="body2" color="text.secondary">
                                                        {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : "—"}
                                                    </Typography>
                                                </TableCell>
                                                <TableCell>
                                                    <Typography variant="body2" color="text.secondary">
                                                        {u.lastLogin ? new Date(u.lastLogin).toLocaleDateString() : "—"}
                                                    </Typography>
                                                </TableCell>
                                                <TableCell align="right">
                                                    <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                                                        <Tooltip title="View details">
                                                            <IconButton
                                                                size="small"
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    setSelectedUser(u);
                                                                }}
                                                            >
                                                                <VisibilityIcon sx={{ fontSize: 16 }} />
                                                            </IconButton>
                                                        </Tooltip>
                                                        <Tooltip title={u.role === "admin" ? "Remove admin" : "Make admin"}>
                                                            <IconButton
                                                                size="small"
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    handleToggleRole(u);
                                                                }}
                                                            >
                                                                <ShieldIcon
                                                                    sx={{ fontSize: 16, color: u.role === "admin" ? "warning.main" : "text.secondary" }}
                                                                />
                                                            </IconButton>
                                                        </Tooltip>
                                                        {u.uid !== user?.uid && (
                                                            <Tooltip title="Delete user">
                                                                <IconButton
                                                                    size="small"
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        setDeleteDialog(u);
                                                                    }}
                                                                >
                                                                    <DeleteIcon sx={{ fontSize: 16, color: "error.main" }} />
                                                                </IconButton>
                                                            </Tooltip>
                                                        )}
                                                    </Stack>
                                                </TableCell>
                                            </TableRow>
                                        )
                                    )}
                                    {filteredUsers.length === 0 && (
                                        <TableRow>
                                            <TableCell colSpan={6} align="center" sx={{ py: 5 }}>
                                                <Typography color="text.secondary">No users found</Typography>
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </TableContainer>
                    </CardContent>
                </Card>
            )}

            {tab === 2 && (
                <Card>
                    <CardContent sx={{ p: 4 }}>
                        <Typography variant="h6" fontWeight={700} mb={3}>
                            System Information
                        </Typography>
                        <Grid container spacing={3}>
                            {[
                                { label: "Encryption", value: "AES-256-GCM", icon: <LockIcon /> },
                                { label: "Key Derivation", value: "PBKDF2 (600K iterations)", icon: <ShieldIcon /> },
                                { label: "Database", value: "Firebase Firestore", icon: <StorageIcon /> },
                                { label: "Architecture", value: "Zero-Knowledge", icon: <AdminPanelSettingsIcon /> },
                            ].map((item) => (
                                <Grid size={{ xs: 12, sm: 6 }} key={item.label}>
                                    <Card sx={{ bgcolor: alpha("#6366f1", 0.04) }}>
                                        <CardContent>
                                            <Stack direction="row" alignItems="center" spacing={1.5}>
                                                <Box sx={{ color: "primary.light" }}>{item.icon}</Box>
                                                <Box>
                                                    <Typography variant="caption" color="text.secondary">
                                                        {item.label}
                                                    </Typography>
                                                    <Typography variant="body1" fontWeight={600}>
                                                        {item.value}
                                                    </Typography>
                                                </Box>
                                            </Stack>
                                        </CardContent>
                                    </Card>
                                </Grid>
                            ))}
                        </Grid>

                        <Divider sx={{ my: 3 }} />

                        <Typography variant="h6" fontWeight={700} mb={2}>
                            Storage Breakdown
                        </Typography>
                        <TableContainer>
                            <Table size="small">
                                <TableHead>
                                    <TableRow>
                                        <TableCell sx={{ fontWeight: 700 }}>User</TableCell>
                                        <TableCell sx={{ fontWeight: 700 }} align="right">Vault Items</TableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {Object.entries(vaultStats.itemsByUser)
                                        .sort((a, b) => b[1] - a[1])
                                        .map(([uid, count]) => {
                                            const u = users.find((x) => x.uid === uid);
                                            return (
                                                <TableRow key={uid}>
                                                    <TableCell>
                                                        <Typography variant="body2">
                                                            {u?.displayName || u?.email || uid.slice(0, 8) + "..."}
                                                        </Typography>
                                                    </TableCell>
                                                    <TableCell align="right">
                                                        <Chip label={count} size="small" color="primary" variant="outlined" />
                                                    </TableCell>
                                                </TableRow>
                                            );
                                        })}
                                    {Object.keys(vaultStats.itemsByUser).length === 0 && (
                                        <TableRow>
                                            <TableCell colSpan={2} align="center" sx={{ py: 3 }}>
                                                <Typography color="text.secondary" variant="body2">
                                                    No vault data yet
                                                </Typography>
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </TableContainer>
                    </CardContent>
                </Card>
            )}

            {/* User Detail Dialog */}
            <Dialog open={!!selectedUser} onClose={() => setSelectedUser(null)} maxWidth="sm" fullWidth>
                {selectedUser && (
                    <>
                        <DialogTitle sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                            <Typography variant="h6" fontWeight={700}>
                                User Details
                            </Typography>
                            <IconButton onClick={() => setSelectedUser(null)} size="small">
                                <CloseIcon />
                            </IconButton>
                        </DialogTitle>
                        <DialogContent>
                            <Box textAlign="center" mb={3}>
                                <Avatar
                                    sx={{
                                        width: 72,
                                        height: 72,
                                        mx: "auto",
                                        mb: 2,
                                        bgcolor: alpha("#6366f1", 0.15),
                                        color: "primary.light",
                                        fontSize: "1.8rem",
                                        fontWeight: 800,
                                    }}
                                >
                                    {(selectedUser.displayName || selectedUser.email).charAt(0).toUpperCase()}
                                </Avatar>
                                <Typography variant="h6" fontWeight={700}>
                                    {selectedUser.displayName || "No name set"}
                                </Typography>
                                <Chip
                                    label={selectedUser.role || "user"}
                                    size="small"
                                    color={selectedUser.role === "admin" ? "warning" : "primary"}
                                    sx={{ mt: 1, fontWeight: 600, textTransform: "capitalize" }}
                                />
                            </Box>

                            <Divider sx={{ mb: 2 }} />

                            {[
                                { icon: <EmailIcon />, label: "Email", value: selectedUser.email },
                                { icon: <PersonIcon />, label: "Display Name", value: selectedUser.displayName || "Not set" },
                                {
                                    icon: <CalendarTodayIcon />,
                                    label: "Joined",
                                    value: selectedUser.createdAt
                                        ? new Date(selectedUser.createdAt).toLocaleString()
                                        : "Unknown",
                                },
                                {
                                    icon: <CalendarTodayIcon />,
                                    label: "Last Login",
                                    value: selectedUser.lastLogin
                                        ? new Date(selectedUser.lastLogin).toLocaleString()
                                        : "Unknown",
                                },
                                {
                                    icon: <StorageIcon />,
                                    label: "Vault Items",
                                    value: String(vaultStats.itemsByUser[selectedUser.uid] || 0),
                                },
                            ].map((row) => (
                                <Stack
                                    key={row.label}
                                    direction="row"
                                    alignItems="center"
                                    spacing={1.5}
                                    sx={{ py: 1.5, borderBottom: "1px solid", borderColor: "divider" }}
                                >
                                    <Box sx={{ color: "text.secondary" }}>{row.icon}</Box>
                                    <Box sx={{ flexGrow: 1 }}>
                                        <Typography variant="caption" color="text.secondary">
                                            {row.label}
                                        </Typography>
                                        <Typography variant="body2" fontWeight={500}>
                                            {row.value}
                                        </Typography>
                                    </Box>
                                </Stack>
                            ))}
                        </DialogContent>
                        <DialogActions sx={{ px: 3, pb: 3 }}>
                            <Button
                                variant="outlined"
                                color={selectedUser.role === "admin" ? "warning" : "primary"}
                                onClick={() => handleToggleRole(selectedUser)}
                                startIcon={<ShieldIcon />}
                                disabled={selectedUser.uid === user?.uid}
                            >
                                {selectedUser.role === "admin" ? "Remove Admin" : "Make Admin"}
                            </Button>
                            {selectedUser.uid !== user?.uid && (
                                <Button
                                    variant="outlined"
                                    color="error"
                                    onClick={() => setDeleteDialog(selectedUser)}
                                    startIcon={<DeleteIcon />}
                                >
                                    Delete User
                                </Button>
                            )}
                        </DialogActions>
                    </>
                )}
            </Dialog>

            {/* Delete Confirmation */}
            <Dialog open={!!deleteDialog} onClose={() => setDeleteDialog(null)}>
                <DialogTitle>Confirm Delete</DialogTitle>
                <DialogContent>
                    <Typography>
                        Are you sure you want to delete <strong>{deleteDialog?.displayName || deleteDialog?.email}</strong>?
                        This will permanently remove their account and all vault data.
                    </Typography>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setDeleteDialog(null)}>Cancel</Button>
                    <Button
                        variant="contained"
                        color="error"
                        onClick={() => deleteDialog && handleDeleteUser(deleteDialog)}
                    >
                        Delete Permanently
                    </Button>
                </DialogActions>
            </Dialog>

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
        </Container>
    );
}
