import { redirect } from "next/navigation";
import { ambilSesi } from "@/lib/sesi";
import { FormLogin } from "./FormLogin";

export const metadata = { title: "Masuk" };

export default async function HalamanLogin() {
  if (await ambilSesi()) redirect("/dashboard");
  return (
    <main id="konten" tabIndex={-1}>
      <FormLogin />
    </main>
  );
}
