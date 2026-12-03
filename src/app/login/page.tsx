
import { GuestOnly } from "@/components/Auth/GuestOnly";
import { Login } from "@/components/Login";

export default function LoginPage() {
    return (
        <GuestOnly>
            <main className="bg-rede-bg">
                <Login />
            </main>
        </GuestOnly>
    )
}
