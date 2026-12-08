import DefaultLayout from "@/layouts/DefaultLayout";

const AppLayout = ({ children }: { children: React.ReactNode }) => {
  return <DefaultLayout>{children}</DefaultLayout>;
};
export default AppLayout;
