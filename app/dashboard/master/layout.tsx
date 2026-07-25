import TopNavbar from "@/components/auth/dashboard/TopNavbar";

export default function MasterLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <TopNavbar role="MASTER" />
      {children}
    </>
  );
}