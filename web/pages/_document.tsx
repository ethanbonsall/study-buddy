/* eslint-disable @next/next/no-title-in-document-head */
import { Html, Head, Main, NextScript } from "next/document";

export default function Document() {
  return (
    <Html lang="en">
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
        <meta name="author" content="Study Buddy Team" />
      </Head>
      <body className="antialiased">
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
