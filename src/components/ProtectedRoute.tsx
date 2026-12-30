import { Navigate, useLocation } from "react-router-dom";
import { forwardRef } from "react";
import { useAuth } from "@/hooks/useAuth";
import { authPath } from "@/lib/authRedirect";

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRole?: string;
  requiredAnyRole?: string[];
}

export const ProtectedRoute = forwardRef<HTMLDivElement, ProtectedRouteProps>(
  ({ children, requiredRole, requiredAnyRole }: ProtectedRouteProps, ref) => {
    const { user, loading, roles } = useAuth();
    const location = useLocation();

    if (loading) {
      return (
        <div className="flex min-h-screen items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
      );
    }

    // Sem cadastro: vai para entrar/cadastrar e volta para esta página.
    if (!user) {
      return <Navigate to={authPath(location.pathname + location.search)} replace />;
    }
    if (requiredRole && !roles.includes(requiredRole)) return <Navigate to="/" replace />;
    if (requiredAnyRole && !requiredAnyRole.some((r) => roles.includes(r))) return <Navigate to="/" replace />;

    return <div ref={ref}>{children}</div>;
  }
);
