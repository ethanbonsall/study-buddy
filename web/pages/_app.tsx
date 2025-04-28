/**
 * Entry point and wrapper for all components in the app.
 *
 * @author Ajay Gandecha <ajay@cs.unc.edu>
 * @author Jade Keegan <jade@cs.unc.edu>
 */

import { ThemeProvider } from "@/components/theme/theme-provider";
import "@/styles/globals.css";
import type { AppProps } from "next/app";
import { AppSidebar } from "@/components/sidebar/app-sidebar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useRouter } from "next/router";
import { Toaster } from "sonner";
import { Analytics } from "@vercel/analytics/next";
import Head from "next/head";

// React Query client to be used globally.
const queryClient = new QueryClient();

export default function App({ Component, pageProps }: AppProps) {
  const router = useRouter();
  // The excludedRoutes array contains routes that should not be added into the global
  // sidebar layout.
  const excludedRoutes = ["/login", "/signup"];

  // If the current route is in the excludedRoutes array, the page is rendered without
  // the global sidebar layout or providers.
  if (excludedRoutes.includes(router.pathname)) {
    return (
      <QueryClientProvider client={queryClient}>
        <Head>
          <title>
            Study Buddy: A place for people to get through school together
          </title>
          <meta
            name="description"
            content="Study Buddy is a community where students can collaborate, learn, and succeed together."
          />
          <meta
            name="keywords"
            content="Study Buddy, student collaboration, education, learning, school, university"
          />
          <meta name="author" content="Study Hub Team" />
        </Head>
        <ThemeProvider
          attribute="class"
          defaultTheme="default"
          enableSystem
          disableTransitionOnChange
        >
          <Component {...pageProps} />
        </ThemeProvider>
      </QueryClientProvider>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider
        attribute="class"
        defaultTheme="default"
        enableSystem
        disableTransitionOnChange
      >
        <SidebarProvider
          style={
            {
              "--sidebar-width": "340px",
            } as React.CSSProperties
          }
        >
          <AppSidebar />
          <SidebarInset>
            <Component {...pageProps} />
            <Analytics />
            <Toaster />
          </SidebarInset>
        </SidebarProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
