import TopNavbar from "@/components/auth/dashboard/TopNavbar";

export default function ConsultantLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <TopNavbar role="CONSULTANT" />
      {children}
    </>
  );
}