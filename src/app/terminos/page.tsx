import type { Metadata } from "next";
import Link from "next/link";
import { LEGAL_LINK, LegalEmail, LegalSection, LegalTemplate } from "@/components/templates/LegalTemplate";
import { LEGAL_OWNER, TERMS_UPDATED, TERMS_VERSION } from "@/lib/legal";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Términos y condiciones",
  description: "Términos y condiciones de uso de Libtual: quién puede usarla, tu cuenta, tu contenido, lo que no está permitido y la ley aplicable.",
  path: "/terminos",
});

export default function TermsPage() {
  return (
    <LegalTemplate title="Términos y condiciones" version={TERMS_VERSION} updated={TERMS_UPDATED}>
      <LegalSection title="1. Quién presta el servicio">
        <p>
          Libtual (libtual.com) es una estantería virtual creada y administrada por {LEGAL_OWNER}, persona natural con domicilio en Colombia. En estos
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
          Debes ser mayor de edad según la ley de tu país. Por eso te pedimos tu país y tu fecha de nacimiento al registrarte o, si ingresas
          con Google, al completar tu perfil. Los datos que das al registrarte
          deben ser verdaderos.
        </p>
      </LegalSection>

      <LegalSection title="4. Tu cuenta">
        <ul className="flex flex-col gap-2">
          <li>Cada cuenta es personal. Eres responsable de lo que se haga con ella y de mantener en secreto tu contraseña o el acceso a la cuenta de Google con la que
            ingresas.</li>
          <li>Si olvidas tu contraseña o quieres cambiarla, puedes elegir una nueva con un código que te enviamos a tu correo.</li>
          <li>Tu nombre de usuario no puede suplantar a otra persona ni ser ofensivo.</li>
          <li>Si crees que alguien entró a tu cuenta sin permiso, escríbenos de inmediato.</li>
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
          <li>Hoy tu estantería solo la ves tú. Si en el futuro otros lectores pueden verla, lo diremos en estos términos antes de que aplique.</li>
          <li>
            Eres responsable de lo que publicas. Las citas de libros deben ser fragmentos breves e indicar su fuente, como permite la ley de derechos de
            autor.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="7. Lo que no está permitido">
        <ul className="flex flex-col gap-2">
          <li>Publicar contenido ilegal, ofensivo o que viole los derechos de otras personas, incluidos los derechos de autor.</li>
          <li>Publicar mensajes de odio o hirientes (ver punto 8).</li>
          <li>Intentar entrar a cuentas ajenas o a partes del servicio que no son para ti.</li>
          <li>Atacar, sobrecargar o interferir con el funcionamiento de Libtual.</li>
          <li>Usar bots o programas automáticos para crear cuentas o contenido de forma masiva, o para extraer información del servicio (ver punto 9).</li>
        </ul>
      </LegalSection>

      <LegalSection title="8. Mensajes de odio y contenido hiriente">
        <p>
          Libtual no acepta mensajes de odio contra comunidades, grupos étnicos o raciales, ni contra personas con algún tipo de discapacidad. Tampoco
          aceptamos mensajes hirientes que ataquen o humillen a una persona.
        </p>
        <p>
          Si identificamos este tipo de contenido, podemos eliminarlo. Si la conducta se repite, podemos eliminar la cuenta desde la que se produce.
        </p>
      </LegalSection>

      <LegalSection title="9. Uso de bots">
        <p>
          No está permitido usar bots ni programas automáticos para crear cuentas o registrar contenido de forma masiva dentro de Libtual, como libros en
          la estantería. Si notamos un abuso de bots, Libtual podrá tomar las medidas que considere necesarias para mitigar la situación.
        </p>
      </LegalSection>

      <LegalSection title="10. Opiniones políticas, religiosas y sociales">
        <p>
          Libtual no está a favor ni en contra de ningún grupo político o religioso. Lo único que prioriza es que no se difundan mensajes de odio.
        </p>
        <p>
          Cada persona puede expresar libremente sus posiciones políticas, religiosas, sociales y de otro tipo, siempre desde el respeto por los demás y
          por la diversidad de cada cultura que habita el planeta.
        </p>
      </LegalSection>

      <LegalSection title="11. Lo que es de Libtual">
        <p>
          El nombre, el logo, el diseño, las ilustraciones y el código de Libtual nos pertenecen o los usamos con permiso de sus autores. Las imágenes de
          los cuadros se ofrecen solo para decorar tu habitación dentro de Libtual.
        </p>
      </LegalSection>

      <LegalSection title="12. Eliminar tu cuenta">
        <p>
          Puedes eliminar tu cuenta cuando quieras desde tu perfil. Al hacerlo se borran de forma permanente tus datos y tus libros. Podemos suspender o
          eliminar una cuenta que incumpla estos términos; salvo en casos graves, te avisaremos antes por correo. Si no terminas de registrarte en
          los 7 días siguientes (no confirmas tu correo o, si ingresas con Google, no completas tu perfil), tu registro se elimina y tendrás que
          registrarte desde el principio. Una cuenta sin confirmar también se elimina antes si el dueño de ese correo ingresa con Google o recupera la
          contraseña, como explica la{" "}
          <Link href="/privacidad" className={LEGAL_LINK}>
            política de privacidad
          </Link>
          .
        </p>
      </LegalSection>

      <LegalSection title="13. Responsabilidad">
        <p>
          Libtual se ofrece tal como está y sin costo. En la medida que lo permita la ley, no respondemos por pérdidas de información, interrupciones del
          servicio o daños indirectos derivados de su uso. Te recomendamos no usar Libtual como el único lugar donde guardas información importante.
        </p>
      </LegalSection>

      <LegalSection title="14. Cambios a estos términos">
        <p>
          Podemos cambiar estos términos en cualquier momento, por ejemplo para agregar funciones, servicios o reglas nuevas. Cuando lo hagamos,
          actualizaremos la versión y la fecha de arriba. Si el cambio es importante, te lo avisaremos antes de que entre en vigor y te pediremos que lo aceptes antes
          de seguir usando Libtual.
        </p>
      </LegalSection>

      <LegalSection title="15. Ley aplicable">
        <p>
          Estos términos se rigen por las leyes de la República de Colombia. Cualquier controversia se resolverá ante los jueces de Colombia, sin perjuicio
          de los derechos que te dé como consumidor la ley de tu país.
        </p>
      </LegalSection>

      <LegalSection title="16. Contacto">
        <p>Si tienes preguntas sobre estos términos, escríbenos a <LegalEmail />.</p>
      </LegalSection>
    </LegalTemplate>
  );
}
