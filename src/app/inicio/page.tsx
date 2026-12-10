import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Bookshelf } from "@/components/organisms/Bookshelf";
import { BookshelfSkeleton } from "@/components/organisms/BookshelfSkeleton";
import { RoomScene } from "@/components/organisms/RoomScene";
import { RoomTemplate } from "@/components/templates/RoomTemplate";
import { bookGenres, getUserBooks } from "@/lib/books";
import { acceptedCurrentLegal } from "@/lib/legal";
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
    supabase.from("profiles").select("id, terms_versions(is_current), privacy_versions(is_current)").eq("id", userId).maybeSingle(),
    getPaintingImages(supabase, userId),
    getUserBooks(supabase, userId),
  ]);
  // Quien ingresó con Google todavía no tiene perfil hasta completar sus datos.
  if (!profile && !profileError) redirect("/completar-perfil");
  // Quien aceptó una versión anterior de los términos o de la privacidad acepta las nuevas antes de seguir.
  if (profile && !acceptedCurrentLegal(profile)) redirect("/aceptar-documentos");

  return (
    <RoomScene paintings={paintings} genres={bookGenres(books)}>
      <Bookshelf books={books} />
    </RoomScene>
  );
}
