import type { Metadata } from "next";
import Link from "next/link";
import { LEGAL_LINK, LegalEmail, LegalSection, LegalTemplate } from "@/components/templates/LegalTemplate";
import { LEGAL_OWNER, TERMS_VERSION } from "@/lib/legal";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Términos y condiciones",
  description: "Términos y condiciones de uso de Libtual: quién puede usarla, tu cuenta, tu contenido, lo que no está permitido y la ley aplicable.",
  path: "/terminos",
});

export default function TermsPage() {
  return (
    <LegalTemplate title="Términos y condiciones" version={TERMS_VERSION}>
      <LegalSection title="1. Quién presta el servicio">
        <p>
          Libtual (libtual.com) es una librería virtual creada y administrada por {LEGAL_OWNER}, persona natural con domicilio en Colombia. En estos
          términos, «Libtual», «nosotros» y «nuestro» se refieren a su responsable. Puedes escribirnos a <LegalEmail />.
        </p>
      </LegalSection>

      <LegalSection title="2. Aceptación">
        <p>
          Al crear una cuenta o usar Libtual aceptas estos términos. Si no estás de acuerdo con ellos, no uses el servicio. El tratamiento de tus datos
          personales se explica en la{" "}
          <Link href="/privacidad" className={LEGAL_LINK}>
            política de privacidad
          </Link>
          .
        </p>
      </LegalSection>

      <LegalSection title="3. Quién puede usar Libtual">
        <p>
          Debes ser mayor de edad según la ley de tu país. Por eso el registro pide tu país y tu fecha de nacimiento. Los datos que das al registrarte
          deben ser verdaderos.
        </p>
      </LegalSection>

      <LegalSection title="4. Tu cuenta">
        <ul className="flex flex-col gap-2">
          <li>Cada cuenta es personal. Eres responsable de lo que se haga con ella y de mantener tu contraseña en secreto.</li>
          <li>Tu nombre de usuario no puede suplantar a otra persona ni ser ofensivo.</li>
          <li>Si crees que alguien entró a tu cuenta sin permiso, cambia tu contraseña y escríbenos.</li>
        </ul>
      </LegalSection>

      <LegalSection title="5. El servicio">
        <p>
          Libtual es gratuito. Te permite guardar los libros que leíste, los que estás leyendo y los que quieres leer, escribir tus comentarios y citas,
          ordenar tu estantería y decorar tu habitación con cuadros.
        </p>
        <p>
          Podemos agregar, cambiar o quitar funciones. Hacemos lo posible para que Libtual funcione siempre, pero no podemos garantizar que esté
          disponible sin interrupciones ni errores.
        </p>
      </LegalSection>

      <LegalSection title="6. Tu contenido">
        <ul className="flex flex-col gap-2">
          <li>Lo que escribes en Libtual (tus libros, comentarios y citas) sigue siendo tuyo.</li>
          <li>
            Nos das permiso, gratuito y no exclusivo, para guardarlo y mostrarlo dentro de Libtual, solo para que el servicio funcione. Ese permiso
            termina cuando lo borras o eliminas tu cuenta.
          </li>
          <li>Hoy tu librería solo la ves tú. Si en el futuro otros lectores pueden verla, lo diremos en estos términos antes de que aplique.</li>
          <li>
            Eres responsable de lo que publicas. Las citas de libros deben ser fragmentos breves e indicar su fuente, como permite la ley de derechos de
            autor.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="7. Lo que no está permitido">
        <ul className="flex flex-col gap-2">
          <li>Publicar contenido ilegal, ofensivo o que viole los derechos de otras personas, incluidos los derechos de autor.</li>
          <li>Intentar entrar a cuentas ajenas o a partes del servicio que no son para ti.</li>
          <li>Atacar, sobrecargar o interferir con el funcionamiento de Libtual.</li>
          <li>Usar programas automáticos para crear cuentas o extraer información del servicio.</li>
        </ul>
      </LegalSection>

      <LegalSection title="8. Lo que es de Libtual">
        <p>
          El nombre, el logo, el diseño, las ilustraciones y el código de Libtual nos pertenecen o los usamos con permiso de sus autores. Las imágenes de
          los cuadros se ofrecen solo para decorar tu habitación dentro de Libtual.
        </p>
      </LegalSection>

      <LegalSection title="9. Eliminar tu cuenta">
        <p>
          Puedes eliminar tu cuenta cuando quieras desde tu perfil. Al hacerlo se borran de forma permanente tus datos y tus libros. Podemos suspender o
          eliminar una cuenta que incumpla estos términos; salvo en casos graves, te avisaremos antes por correo.
        </p>
      </LegalSection>

      <LegalSection title="10. Responsabilidad">
        <p>
          Libtual se ofrece tal como está y sin costo. En la medida que lo permita la ley, no respondemos por pérdidas de información, interrupciones del
          servicio o daños indirectos derivados de su uso. Te recomendamos no usar Libtual como el único lugar donde guardas información importante.
        </p>
      </LegalSection>

      <LegalSection title="11. Cambios a estos términos">
        <p>
          Si cambiamos estos términos, actualizaremos la fecha de arriba. Si el cambio es importante, te lo avisaremos y te pediremos que lo aceptes
          antes de seguir usando Libtual.
        </p>
      </LegalSection>

      <LegalSection title="12. Ley aplicable">
        <p>
          Estos términos se rigen por las leyes de la República de Colombia. Cualquier controversia se resolverá ante los jueces de Colombia, sin perjuicio
          de los derechos que te dé como consumidor la ley de tu país.
        </p>
      </LegalSection>

      <LegalSection title="13. Contacto">
        <p>Si tienes preguntas sobre estos términos, escríbenos a <LegalEmail />.</p>
      </LegalSection>
    </LegalTemplate>
  );
}
