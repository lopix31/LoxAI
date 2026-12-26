import {
  Outlet,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import { DefaultCatchBoundary } from "@/components/DefaultCatchBoundary";
import { LoginPage } from "@/components/auth/LoginPage";
import { RegisterPage } from "@/components/auth/RegisterPage";
import { ForgotPasswordPage } from "@/components/auth/ForgotPasswordPage";
import { ResetPasswordPage } from "@/components/auth/ResetPasswordPage";
import { MfaPage } from "@/components/auth/MfaPage";
import { ConsentPage } from "@/components/auth/ConsentPage";
import WorkspacePage from "@/pages/WorkspacePage";
import SettingsPage from "@/pages/SettingsPage";
import AdminPage from "@/pages/AdminPage";
import { GoogleAuthPage } from "@/components/auth/GoogleAuthPage";

const rootRoute = createRootRoute({
  component: () => <Outlet />,
  errorComponent: DefaultCatchBoundary,
});

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: () => <WorkspacePage initialChatId={null} />,
});

const chatRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/chat/$chatId",
  component: function ChatRouteComponent() {
    const { chatId } = chatRoute.useParams();
    return <WorkspacePage initialChatId={chatId} />;
  },
});

const settingsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/settings",
  component: SettingsPage,
});

const adminRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/admin",
  component: AdminPage,
});

const googleLoginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/login/google",
  component: GoogleAuthPage,
});

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/login",
  component: LoginPage,
});

const registerRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/register",
  component: RegisterPage,
});

const forgotRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/forgot-password",
  component: ForgotPasswordPage,
});

const resetRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/reset-password",
  component: ResetPasswordPage,
});

const mfaRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/mfa",
  component: MfaPage,
});

const consentRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/oauth/consent",
  component: ConsentPage,
});

const routeTree = rootRoute.addChildren([
  indexRoute,
  chatRoute,
  settingsRoute,
  adminRoute,
  loginRoute,
  googleLoginRoute,
  registerRoute,
  forgotRoute,
  resetRoute,
  mfaRoute,
  consentRoute,
]);

const basepath =
  typeof import.meta !== "undefined" && import.meta.env?.BASE_URL
    ? import.meta.env.BASE_URL
    : "/";

export const router = createRouter({
  routeTree,
  basepath,
  defaultPreload: "intent",
});
