import { useEffect } from "react";
import { useRouter } from "next/router";
import { getUser } from "../lib/auth";

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    const user = getUser();
    if (!user) {
      router.replace("/login");
    } else if (user.role === "HR") {
      router.replace("/hr/dashboard");
    } else {
      router.replace("/employee/survey");
    }
  }, [router]);

  return null;
}
