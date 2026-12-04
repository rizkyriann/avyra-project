import { AuthSplitLayout } from "@/components/auth-split-layout";
import { AdminLoginForm } from "@/components/admin-login-form";

export default function AdminLoginPage() {
  return (
    <AuthSplitLayout>
      <AdminLoginForm />
    </AuthSplitLayout>
  );
}
