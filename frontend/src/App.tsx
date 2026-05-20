import { useEffect } from "react";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import Layout from "./Layout";
import Error404 from "./Errors/Error404";
import CreateUserForm from "./components/users/CreateUserForm";
import UserList from "./components/users/UserList";
import EditUserForm from "./components/users/EditUserForm";
import LoginForm from "./components/auth/LoginForm";
import SignupForm from "./components/auth/SignupForm";
import PostFeed from "./components/posts/PostFeed";
import { useUserStore } from "./hooks/useUserStore";

// Configure browser routes and associate them with layout shells and subview forms.
const router = createBrowserRouter([
  {
    path: "/",
    element: <Layout />,
    errorElement: <Error404 />,
    children: [
      {
        index: true,
        element: <PostFeed />,
      },
      {
        path: "login",
        element: <LoginForm />,
      },
      {
        path: "signup",
        element: <SignupForm />,
      },
      {
        path: "super-secret-user-provisioning-1337-testing",
        element: <CreateUserForm />,
      },
      {
        path: "users",
        element: <UserList />,
      },
      {
        path: "users/edit/:id",
        element: <EditUserForm />,
      },
    ],
  },
]);

/**
 * Entrypoint router provider mounting the routing configurations onto the react lifecycle.
 * Runs session restore query on component mount.
 */
const App = () => {
  const checkAuth = useUserStore((s) => s.checkAuth);

  // Eagerly verify cookie authentication state at boot
  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  return <RouterProvider router={router} />;
};

export default App;