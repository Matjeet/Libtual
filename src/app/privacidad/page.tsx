import type { Metadata } from "next";
import Link from "next/link";
import { LEGAL_LINK, LegalEmail, LegalSection, LegalTemplate } from "@/components/templates/LegalTemplate";
import { LEGAL_OWNER, PRIVACY_UPDATED, PRIVACY_VERSION } from "@/lib/legal";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Política de privacidad",
  description: "Política de privacidad de Libtual: qué datos guardamos, para qué los usamos, con quién los compartimos y cómo ejercer tus derechos.",
  path: "/privacidad",
});

// Política de tratamiento de datos personales según la Ley 1581 de 2012 de Colombia y su decreto reglamentario.
export default function PrivacyPage() {
  return (
    <LegalTemplate title="Política de privacidad" version={PRIVACY_VERSION} updated={PRIVACY_UPDATED}>
      <LegalSection title="1. Responsable de tus datos">
        <p>
          El responsable del tratamiento de tus datos personales es {LEGAL_OWNER}, persona natural con domicilio en Colombia, creador y administrador de
          Libtual (libtual.com). Puedes escribirle a <LegalEmail />.
        </p>
        <p>
          Esta política cumple la Ley 1581 de 2012 de Colombia y su reglamentación. Complementa los{" "}
          <Link href="/terminos" className={LEGAL_LINK}>
            términos y condiciones
          </Link>
          .
        </p>
      </LegalSection>

      <LegalSection title="2. Qué datos guardamos">
        <ul className="flex flex-col gap-2">
          <li>
            <strong>Al registrarte:</strong> tu correo, tu contraseña, tu nombre de usuario, tu país y tu fecha de nacimiento, y qué versión de
            los términos y de esta política aceptaste y cuándo. La contraseña se guarda
            cifrada: nadie puede leerla, ni siquiera nosotros.
          </li>
          <li>
            <strong>Si ingresas con Google:</strong> Google nos entrega tu correo, tu nombre y tu foto de perfil, que quedan guardados con tu cuenta; en
            Libtual solo usamos el correo. No recibimos tu contraseña de Google. El nombre de usuario, el país y la fecha de nacimiento nos los das tú al
            completar tu perfil, y en ese paso aceptas los términos y esta política. Si no completas tu perfil, tu cuenta queda sin terminar: no la usamos
            para nada y la borramos, con lo que Google nos entregó, a los 7 días o en cuanto eliges usar otra cuenta.
          </li>
          <li>
            <strong>Códigos de confirmación:</strong> un código de 6 dígitos que te enviamos para confirmar tu correo (al registrarte o si ingresas sin haberlo confirmado),
            para recuperar o cambiar tu contraseña o, si ingresas con Google, para confirmar que quieres eliminar tu cuenta. Vence a los 15 minutos y se borra en cuanto lo usas. Para evitar abusos, también anotamos cuándo pides un código para recuperar tu contraseña y
            cuántos llevas en el día.
          </li>
          <li>
            <strong>Lo que guardas en tu estantería:</strong> tus libros (título, autor, año, páginas, género, estado de lectura, comentario, cita, colores y
            letras), su orden y los cuadros que eliges.
          </li>
          <li>
            <strong>En tu dispositivo:</strong> cookies de inicio de sesión, para que no tengas que ingresar en cada visita. Se borran al cerrar sesión; si no
            la cierras, pueden durar hasta 400 días. Mientras confirmas tu correo usamos otra cookie, que se borra al confirmarlo o al día siguiente. Mientras recuperas o cambias tu contraseña usamos otra, que se borra al elegir la nueva, al cerrar sesión o cuando vence el código. El tema que eliges (claro u oscuro) se guarda en el almacenamiento de tu navegador. No usamos cookies de
            publicidad ni de analítica.
          </li>
          <li>
            <strong>Registros técnicos:</strong> nuestros proveedores guardan por un tiempo limitado datos como tu dirección IP y tu navegador, para que el
            servicio funcione y para protegerlo.
          </li>
        </ul>
        <p>No pedimos datos sensibles, como tu salud, tu religión o tu opinión política.</p>
      </LegalSection>

      <LegalSection title="3. Para qué los usamos">
        <ul className="flex flex-col gap-2">
          <li>Crear y administrar tu cuenta.</li>
          <li>Comprobar que eres mayor de edad según la ley de tu país.</li>
          <li>Guardar tu estantería y mostrártela.</li>
          <li>Enviarte correos del servicio, como la confirmación del registro o los cambios a esta política.</li>
          <li>Guardar la prueba de que aceptaste los términos y esta política.</li>
          <li>Proteger Libtual y evitar abusos.</li>
          <li>Cumplir lo que nos exija la ley.</li>
        </ul>
        <p>No vendemos tus datos ni los usamos para publicidad.</p>
      </LegalSection>

      <LegalSection title="4. Tu autorización">
        <p>
          Al crear tu cuenta y aceptar esta política nos autorizas a tratar tus datos para las finalidades de arriba. Puedes revocar esa autorización
          cuando quieras, como se explica en el punto 8.
        </p>
      </LegalSection>

      <LegalSection title="5. Con quién los compartimos">
        <p>Solo con los proveedores que hacen funcionar Libtual, que tratan tus datos por encargo nuestro y no pueden usarlos para nada más:</p>
        <ul className="flex flex-col gap-2">
          <li>
            <strong>Supabase:</strong> base de datos, cuentas y archivos.
          </li>
          <li>
            <strong>Vercel:</strong> alojamiento de la aplicación.
          </li>
          <li>
            <strong>Resend:</strong> envío de correos del servicio, como el código para confirmar tu correo.
          </li>
          <li>
            <strong>Google:</strong> solo si eliges ingresar con Google. Comprueba quién eres y nos entrega los datos del punto 2.
          </li>
        </ul>
        <p>
          Sus servidores están fuera de Colombia, así que tus datos se transmiten a otros países. Elegimos proveedores con medidas de seguridad y
          compromisos de protección de datos adecuados. Fuera de ellos, solo compartiríamos tus datos con una autoridad que los pida conforme a la ley.
        </p>
      </LegalSection>

      <LegalSection title="6. Cuánto tiempo los guardamos">
        <p>
          Mientras tengas tu cuenta. Si la eliminas, tus datos y tus libros se borran de forma permanente. Las copias de seguridad de los proveedores
          pueden tardar un tiempo limitado en borrarse. La base de datos de Libtual estará vigente mientras el servicio funcione.
        </p>
        <p>
          Si no terminas de registrarte, borramos tu registro de la base de datos a los 7 días y tendrás que registrarte desde el principio. Con
          correo y contraseña, el registro termina cuando confirmas tu correo; el plazo cuenta desde que llenas el formulario de registro. Con Google,
          termina cuando completas tu perfil; el plazo cuenta desde que ingresas por primera vez. Antes de terminar el registro no puedes entrar a tu
          estantería, así que no se pierde ningún libro: solo los datos que diste al registrarte.
        </p>
        <p>
          Una cuenta que no ha confirmado su correo también se borra antes de los 7 días si el dueño de ese correo lo demuestra: al ingresar con
          Google o al escribir el código para recuperar la contraseña. Así nadie puede quedarse con una cuenta creada con un correo ajeno.
        </p>
      </LegalSection>

      <LegalSection title="7. Tus derechos">
        <p>Como titular de tus datos tienes derecho a:</p>
        <ul className="flex flex-col gap-2">
          <li>Conocerlos, actualizarlos y corregirlos.</li>
          <li>Pedir prueba de la autorización que nos diste.</li>
          <li>Saber cómo los usamos.</li>
          <li>Revocar tu autorización y pedir que los borremos.</li>
          <li>Consultarlos gratis.</li>
          <li>Presentar quejas ante la Superintendencia de Industria y Comercio (SIC).</li>
        </ul>
        <p>Algunos los puedes ejercer tú mismo: cambiar tu nombre de usuario o tu contraseña desde tu perfil, o eliminar tu cuenta, que borra todos tus datos.</p>
      </LegalSection>

      <LegalSection title="8. Cómo ejercerlos">
        <p>
          Escribe a <LegalEmail /> desde el correo de tu cuenta, con tu nombre de usuario y lo que necesitas.
        </p>
        <ul className="flex flex-col gap-2">
          <li>
            <strong>Consultas</strong> (conocer tus datos o cómo los usamos): respondemos en máximo 10 días hábiles. Si necesitamos más tiempo, te
            avisaremos y responderemos en máximo 5 días hábiles más.
          </li>
          <li>
            <strong>Reclamos</strong> (corregir, borrar o revocar la autorización): respondemos en máximo 15 días hábiles. Si necesitamos más tiempo, te
            avisaremos y responderemos en máximo 8 días hábiles más.
          </li>
        </ul>
        <p>Si no quedas conforme con la respuesta, puedes acudir a la Superintendencia de Industria y Comercio.</p>
      </LegalSection>

      <LegalSection title="9. Cómo los protegemos">
        <p>
          La conexión a Libtual siempre va cifrada (HTTPS), las contraseñas se guardan cifradas y las reglas de la base de datos solo te dejan ver y
          cambiar tus propios datos. Al recuperar o cambiar tu contraseña cerramos todas tus sesiones abiertas. Ningún sistema es perfecto: si ocurre un incidente que afecte tus datos, te lo avisaremos.
        </p>
      </LegalSection>

      <LegalSection title="10. Menores de edad">
        <p>Libtual es solo para mayores de edad. Si sabemos que una cuenta es de un menor, la eliminaremos con sus datos.</p>
      </LegalSection>

      <LegalSection title="11. Cambios a esta política">
        <p>
          Podemos cambiar esta política en cualquier momento, por ejemplo si agregamos un proveedor nuevo, un servicio adicional o publicidad dentro de
          Libtual. Cuando lo hagamos, actualizaremos la versión y la fecha de arriba. Si el cambio es importante, te lo avisaremos antes de que entre en vigor y, si
          necesitamos tu autorización para un tratamiento nuevo, te pediremos que la aceptes antes de seguir usando Libtual.
        </p>
      </LegalSection>

      <LegalSection title="12. Contacto">
        <p>
          Si tienes preguntas sobre tus datos, escríbenos a <LegalEmail />.
        </p>
      </LegalSection>
    </LegalTemplate>
  );
}
