import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AcceptLegalDialog } from "@/components/organisms/AcceptLegalDialog";
import { Bookshelf } from "@/components/organisms/Bookshelf";
import { BookshelfSkeleton } from "@/components/organisms/BookshelfSkeleton";
import { RoomScene } from "@/components/organisms/RoomScene";
import { RoomTemplate } from "@/components/templates/RoomTemplate";
import { bookGenres, getUserBooks } from "@/lib/books";
import { changedLegalDocs } from "@/lib/legal";
import { getPaintingImages } from "@/lib/paintings";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Inicio" };

export default function HomePage() {
  return (
    <RoomTemplate>
      <Suspense fallback={<BookshelfSkeleton />}>
        <AuthenticatedHome />
      </Suspense>
    </RoomTemplate>
  );
}

// El proxy ya redirige sin sesión; esta es la verificación autoritativa.
async function AuthenticatedHome() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/ingresar");
  const userId = data.claims.sub;
  const [{ data: profile, error: profileError }, paintings, books] = await Promise.all([
    supabase.from("profiles").select("id, must_accept_legal, terms_versions(is_current), privacy_versions(is_current)").eq("id", userId).maybeSingle(),
    getPaintingImages(supabase, userId),
    getUserBooks(supabase, userId),
  ]);
  // Quien ingresó con Google todavía no tiene perfil hasta completar sus datos.
  if (!profile && !profileError) redirect("/completar-perfil");

  return (
    <>
      <RoomScene paintings={paintings} genres={bookGenres(books)}>
        <Bookshelf books={books} />
      </RoomScene>
      {/* Cambió la versión mayor de un documento legal: hay que aceptarla antes de seguir (lo activa el SQL de la release). */}
      {profile?.must_accept_legal && <AcceptLegalDialog docs={changedLegalDocs(profile)} />}
    </>
  );
}
