// Privacy page. If what the site stores or who it relies on changes, update this text and its date.
// Links are written like this: [text](https://…)
export const DATE = '2026-12-30';

export const PRIVACY = {
  es: {
    path: 'privacidad', link: 'Privacidad', title: 'Qué guardamos y qué no',
    description: 'Qué guarda Chrono Wish cuando votas, qué no guarda y quiénes intervienen.',
    intro: 'Chrono Wish cuenta votos, no personas. Guardamos lo mínimo para que cada cuenta vote una sola vez.',
    back: 'Volver al contador', date: 'Última actualización: ',
    parts: [
      ['Lo que recibimos de Google', ['Al votar, Google nos confirma tu cuenta con un identificador: un número que no dice quién eres. No pedimos tu nombre, tu correo ni tu foto.', 'Usamos ese número en el momento para crear un código irreversible, y no lo guardamos ni lo compartimos.']],
      ['Lo que guardamos', ['El código irreversible de cada cuenta que ya votó. Solo sirve para no contarla dos veces.', 'Sumas de votos por opción, por país y por hora, y cuántos intentos se bloquearon. Con esas sumas se hacen los resultados que ves en el sitio.', 'Un número al azar por cada intento de voto, para que cada prueba contra bots sirva una sola vez. No dice quién eres, caduca en diez minutos y se borra con los votos siguientes.', 'El código no queda ligado a lo que elegiste.']],
      ['Lo que no guardamos', ['Tu nombre, tu correo, tu dirección IP ni tu ubicación. La IP se usa un momento para frenar abusos y para saber el país del voto.', 'No hay publicidad ni herramientas para seguirte, y no vendemos ni regalamos datos.']],
      ['Lo que queda en tu navegador', ['Una cookie con tu elección, para no perderla mientras pasas por Google. Se borra al terminar y dura diez minutos como máximo.', 'También una copia de tus opciones en la pestaña, por si algo falla. Se borra cuando tu voto se cuenta o cuando cierras la pestaña.']],
      ['Quiénes intervienen', ['Google confirma tu cuenta, según su [política de privacidad](https://policies.google.com/privacy).', 'Cloudflare aloja el sitio y la base de datos, y comprueba que no seas un bot. Para eso recibe tu IP y datos técnicos de tu navegador, según su [política de privacidad](https://www.cloudflare.com/privacypolicy/) y la de [Turnstile](https://www.cloudflare.com/turnstile-privacy-policy/), su prueba contra bots.']],
      ['Cuidado y borrado', ['El sitio funciona con conexión cifrada. La clave con la que se crean los códigos está separada de la base de datos.', 'Guardamos los códigos y las sumas mientras el contador siga abierto. Si algún día cierra, borraremos los códigos.', 'Con tu nombre o tu correo no podemos encontrar tu código, y tu voto ya está sumado con los demás. Por eso no podemos buscar, cambiar ni borrar un voto concreto.', 'Puedes quitarle a Chrono Wish el acceso a tu cuenta en [tu cuenta de Google](https://myaccount.google.com/connections). Tu voto seguirá contando.']],
      ['Cambios', ['Si algo de esto cambia, lo diremos en esta página y actualizaremos la fecha.']],
    ],
    contact: ['Contacto', 'Para dudas sobre privacidad, escribe a '],
  },
  en: {
    path: 'privacy', link: 'Privacy', title: 'What we keep and what we don’t',
    description: 'What Chrono Wish keeps when you vote, what it doesn’t, and who else is involved.',
    intro: 'Chrono Wish counts votes, not people. We keep the minimum needed for each account to vote only once.',
    back: 'Back to the counter', date: 'Last updated: ',
    parts: [
      ['What we receive from Google', ['When you vote, Google confirms your account with an identifier: a number that doesn’t say who you are. We don’t ask for your name, email or photo.', 'We use that number on the spot to create an irreversible code. We don’t store it or share it.']],
      ['What we keep', ['The irreversible code of each account that has voted. Its only use is to avoid counting it twice.', 'Vote totals by option, country and hour, and how many attempts were blocked. The results you see on the site come from those totals.', 'A random number for each attempt to vote, so that each bot check works only once. It doesn’t say who you are, expires after ten minutes and is deleted as new votes come in.', 'The code is not linked to what you chose.']],
      ['What we don’t keep', ['Your name, email, IP address or location. Your IP is used for a moment to stop abuse and to tell which country the vote comes from.', 'There are no ads and no tracking tools, and we don’t sell or give away data.']],
      ['What stays in your browser', ['A cookie with your choices, so they aren’t lost while you go through Google. It is deleted when you finish and lasts ten minutes at most.', 'Also a copy of your choices in the tab, in case something fails. It is deleted when your vote is counted or when you close the tab.']],
      ['Who else is involved', ['Google confirms your account, under its [privacy policy](https://policies.google.com/privacy).', 'Cloudflare hosts the site and the database, and checks that you’re not a bot. To do that it receives your IP and technical data about your browser, under its [privacy policy](https://www.cloudflare.com/privacypolicy/) and that of [Turnstile](https://www.cloudflare.com/turnstile-privacy-policy/), its bot check.']],
      ['Protection and deletion', ['The site uses an encrypted connection. The key used to create the codes is kept apart from the database.', 'We keep the codes and totals for as long as the counter is open. If it ever closes, we will delete the codes.', 'We can’t find your code from your name or email, and your vote is already added up with everyone else’s. That is why we can’t look up, change or delete a particular vote.', 'You can remove Chrono Wish’s access to your account in [your Google Account](https://myaccount.google.com/connections). Your vote will still count.']],
      ['Changes', ['If any of this changes, we will say so on this page and update the date.']],
    ],
    contact: ['Contact', 'For privacy questions, write to '],
  },
  ja: {
    path: 'privacy', link: 'プライバシー', title: '保存するもの、しないもの',
    description: 'Chrono Wishが投票時に保存するもの、保存しないもの、関係する事業者について。',
    intro: 'Chrono Wishが数えるのは票であり、個人ではありません。1アカウント1票を守るために必要な最小限だけを保存します。',
    back: 'カウンターに戻る', date: '最終更新日：',
    parts: [
      ['Googleから受け取るもの', ['投票時に、Googleは識別子でアカウントを確認します。これは、あなたが誰かを示さない番号です。名前、メールアドレス、写真は求めません。', 'この番号はその場で元に戻せないコードに変換し、番号そのものは保存も共有もしません。']],
      ['保存するもの', ['投票済みアカウントの、元に戻せないコード。二重に数えないためだけに使います。', '選択肢・国・時間ごとの票数の合計と、止めた試行の回数。サイトの結果はこの合計から作られます。', '投票の試行ごとのランダムな番号。ボット確認を一度しか使えないようにするためのものです。あなたが誰かを示さず、10分で期限が切れ、その後の投票の際に削除されます。', 'コードは、あなたの選択とは結び付けられません。']],
      ['保存しないもの', ['名前、メールアドレス、IPアドレス、位置情報。IPアドレスは、不正を防ぎ、投票元の国を知るために一時的に使うだけです。', '広告や追跡ツールはありません。データの販売や提供もしません。']],
      ['ブラウザに残るもの', ['Googleでの確認中に選択内容が失われないようにするためのCookie。完了すると削除され、長くても10分で期限が切れます。', '問題が起きたときのために、選択内容のコピーをタブにも残します。投票が集計されるか、タブを閉じると削除されます。']],
      ['関係する事業者', ['Googleは、同社の[プライバシーポリシー](https://policies.google.com/privacy)に基づいてアカウントを確認します。', 'Cloudflareは、サイトとデータベースを運用し、ボットでないことを確認します。そのために、IPアドレスとブラウザの技術的な情報を受け取ります。詳しくは、同社の[プライバシーポリシー](https://www.cloudflare.com/privacypolicy/)と、ボット対策機能[Turnstile](https://www.cloudflare.com/turnstile-privacy-policy/)のポリシーをご覧ください。']],
      ['保護と削除', ['サイトとの通信は暗号化されています。コードを作るための鍵は、データベースとは別に保管しています。', 'コードと合計は、カウンターを公開している間保存します。終了する場合は、コードを削除します。', '名前やメールアドレスからあなたのコードを見つけることはできず、票はすでに全体に合算されています。そのため、特定の票を探したり、変更したり、削除したりすることはできません。', 'Chrono Wishのアクセス権は[Googleアカウント](https://myaccount.google.com/connections)から取り消せます。取り消しても、票は有効なままです。']],
      ['変更', ['内容が変わった場合は、このページでお知らせし、日付を更新します。']],
    ],
    contact: ['お問い合わせ', 'プライバシーに関するご質問はこちらへ：'],
  },
};
