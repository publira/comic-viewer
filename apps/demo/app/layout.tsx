import type { Metadata } from "next";

import { DemoNavigation } from "./_components/demo-navigation";
import { PageSetProvider } from "./_components/page-set-context";

import "@publira/comic-viewer/default.css";
import "./globals.css";

export const metadata: Metadata = {
  description: "A demo application showcasing the Comic Viewer component",
  title: "Comic Viewer Demo",
};

const RootLayout = ({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) => (
  <html lang="en">
    <body>
      <PageSetProvider>
        <DemoNavigation />
        {children}
      </PageSetProvider>
    </body>
  </html>
);

export default RootLayout;
