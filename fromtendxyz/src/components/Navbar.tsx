import { useState } from "react";
import { Link as RouterLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import AppBar from "@mui/material/AppBar";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Box from "@mui/material/Box";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Avatar from "@mui/material/Avatar";
import ListItemIcon from "@mui/material/ListItemIcon";
import Divider from "@mui/material/Divider";
import Tooltip from "@mui/material/Tooltip";
import Chip from "@mui/material/Chip";
import ShieldIcon from "@mui/icons-material/Shield";
import LockIcon from "@mui/icons-material/Lock";
import VpnKeyIcon from "@mui/icons-material/VpnKey";
import SettingsIcon from "@mui/icons-material/Settings";
import LogoutIcon from "@mui/icons-material/Logout";
import PersonIcon from "@mui/icons-material/Person";
import AdminPanelSettingsIcon from "@mui/icons-material/AdminPanelSettings";

export default function Navbar() {
    const { user, isAdmin, logout } = useAuth();
    const location = useLocation();
    const navigate = useNavigate();
    const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
    const isAuth = location.pathname === "/login" || location.pathname === "/register" || location.pathname === "/forgot-password";

    async function handleLogout() {
        setAnchorEl(null);
        await logout();
        navigate("/");
    }

    return (
        <AppBar position="fixed">
            <Toolbar sx={{ px: { xs: 2, md: 4 } }}>
                {/* Brand */}
                <Box
                    component={RouterLink}
                    to={user ? "/dashboard" : "/"}
                    sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 1,
                        textDecoration: "none",
                        color: "inherit",
                        mr: 4,
                    }}
                >
                    <ShieldIcon sx={{ fontSize: 28, color: "primary.light" }} />
                    <Typography
                        variant="h6"
                        sx={{
                            fontWeight: 800,
                            fontSize: "1.3rem",
                            background: "linear-gradient(135deg, #6366f1, #8b5cf6, #a78bfa)",
                            WebkitBackgroundClip: "text",
                            WebkitTextFillColor: "transparent",
                        }}
                    >
                        Vaultly
                    </Typography>
                </Box>

                <Box sx={{ flexGrow: 1 }} />

                {/* Nav Items */}
                {!user ? (
                    !isAuth && (
                        <Box sx={{ display: "flex", gap: 1, alignItems: "center" }}>
                            <Button
                                component={RouterLink}
                                to="/generator"
                                color="inherit"
                                startIcon={<VpnKeyIcon />}
                                sx={{ color: location.pathname === "/generator" ? "primary.light" : "text.secondary" }}
                            >
                                Generator
                            </Button>
                            <Button
                                component={RouterLink}
                                to="/login"
                                color="inherit"
                                sx={{ color: "text.secondary" }}
                            >
                                Sign In
                            </Button>
                            <Button
                                component={RouterLink}
                                to="/register"
                                variant="contained"
                                color="primary"
                                size="small"
                            >
                                Get Started
                            </Button>
                        </Box>
                    )
                ) : (
                    <Box sx={{ display: "flex", gap: 0.5, alignItems: "center" }}>
                        <Button
                            component={RouterLink}
                            to="/dashboard"
                            startIcon={<LockIcon />}
                            sx={{
                                color: location.pathname === "/dashboard" ? "primary.light" : "text.secondary",
                            }}
                        >
                            Vault
                        </Button>
                        <Button
                            component={RouterLink}
                            to="/generator"
                            startIcon={<VpnKeyIcon />}
                            sx={{
                                color: location.pathname === "/generator" ? "primary.light" : "text.secondary",
                            }}
                        >
                            Generator
                        </Button>

                        {/* Admin Link */}
                        {isAdmin && (
                            <Button
                                component={RouterLink}
                                to="/admin"
                                startIcon={<AdminPanelSettingsIcon />}
                                sx={{
                                    color: location.pathname === "/admin" ? "warning.main" : "text.secondary",
                                }}
                            >
                                Admin
                            </Button>
                        )}

                        {/* User Menu */}
                        <Tooltip title="Account">
                            <IconButton onClick={(e) => setAnchorEl(e.currentTarget)} sx={{ ml: 1 }}>
                                <Avatar
                                    sx={{
                                        width: 34,
                                        height: 34,
                                        bgcolor: isAdmin ? "warning.main" : "primary.main",
                                        fontSize: "0.9rem",
                                        fontWeight: 700,
                                    }}
                                >
                                    {user.displayName?.charAt(0).toUpperCase() || user.email?.charAt(0).toUpperCase()}
                                </Avatar>
                            </IconButton>
                        </Tooltip>

                        <Menu
                            anchorEl={anchorEl}
                            open={Boolean(anchorEl)}
                            onClose={() => setAnchorEl(null)}
                            transformOrigin={{ horizontal: "right", vertical: "top" }}
                            anchorOrigin={{ horizontal: "right", vertical: "bottom" }}
                            slotProps={{
                                paper: {
                                    sx: {
                                        mt: 1,
                                        minWidth: 220,
                                        background: "#111633",
                                        border: "1px solid rgba(99,102,241,0.15)",
                                    },
                                },
                            }}
                        >
                            <Box sx={{ px: 2, py: 1.5 }}>
                                <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                                    <Typography variant="body2" fontWeight={600}>
                                        {user.displayName}
                                    </Typography>
                                    {isAdmin && (
                                        <Chip label="Admin" size="small" color="warning" sx={{ height: 20, fontSize: "0.65rem", fontWeight: 700 }} />
                                    )}
                                </Box>
                                <Typography variant="caption" color="text.secondary">
                                    {user.email}
                                </Typography>
                            </Box>
                            <Divider />
                            <MenuItem onClick={() => { setAnchorEl(null); navigate("/dashboard"); }}>
                                <ListItemIcon><PersonIcon fontSize="small" /></ListItemIcon>
                                My Vault
                            </MenuItem>
                            <MenuItem onClick={() => { setAnchorEl(null); navigate("/settings"); }}>
                                <ListItemIcon><SettingsIcon fontSize="small" /></ListItemIcon>
                                Settings
                            </MenuItem>
                            {isAdmin && (
                                <MenuItem onClick={() => { setAnchorEl(null); navigate("/admin"); }}>
                                    <ListItemIcon><AdminPanelSettingsIcon fontSize="small" sx={{ color: "warning.main" }} /></ListItemIcon>
                                    Admin Panel
                                </MenuItem>
                            )}
                            <Divider />
                            <MenuItem onClick={handleLogout} sx={{ color: "error.main" }}>
                                <ListItemIcon><LogoutIcon fontSize="small" sx={{ color: "error.main" }} /></ListItemIcon>
                                Sign Out
                            </MenuItem>
                        </Menu>
                    </Box>
                )}
            </Toolbar>
        </AppBar>
    );
}
