import { Outlet } from "react-router-dom";
import Navbar from "./components/navigation/Navbar";

/**
 * Shell layout wrapping the general view.
 * Persists navigation headers and exposes nested routing via react-router Outlet.
 */
const Layout = () => {
    return (
        <main>
            <Navbar />
            <Outlet />
        </main>
    );
};

export default Layout;
