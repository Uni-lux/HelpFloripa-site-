# Área: Login, cadastro, senha, e-mails da conta, páginas institucionais e Google

Arquivos: login.* cadastro.js cadastre-se.html recuperar-senha.* verificar-email.html verificar.js conta.js conta-pagina.js conta.html conta-acao.* conta-na-hora.js acesso.* auth-guard.js senha-forte.js seguranca.js info.css ajuda.html termos.html privacidade.html seguranca.html diretrizes.html sobre.html contato.html clientes.html profissionais.html socios-parcerias.html como-ordenamos.html 404.html link.html sitemap.xml robots.txt functions/emails-conta.js functions/entrar.js
Testes: t-sem-login t-entrar t-emails-conta t-cadastro-passos t-cadastro-protecao t-login-protecao t-conta-acao t-senha-forte t-endereco-limpo t-area1 t-nascimento

## Onde estamos (01/01/2027)
- Pronto: entrar por e-mail, @ ou celular; cadastro em 3 passos; e-mails próprios pelo Resend; páginas institucionais refeitas.
- O provedor E-mail/senha está desativado no console de propósito, com o site fechado: ligar só no lançamento.
- Todas as páginas têm a proteção contra embutir (`hfSoSozinha`, 01/01/2027): a página nasce escondida e só aparece sozinha, na rede ou em quadro daqui. Página nova: copiar o bloco do `<head>` de uma parecida; `t-sem-embutir` confere a pasta inteira.

## Decidido pelo dono (não desfazer)
- Login só por e-mail e senha, sem Google/Facebook. Idade mínima 16 anos.
- Login e cadastro com duas colunas no computador (ele escolheu).
- Atendimento só pelo Suporte: sem WhatsApp, e-mail ou Instagram para isso.

## Armadilhas
- Não voltar ao `getAuth`: a conta abre do aparelho e confere depois (conta-na-hora.js).
- Mesma mensagem e mesmo tempo para conta que existe e que não existe.
- Redirecionar sem login: só `window.__hfIrLogin` (duas navegações juntas travam a aba).
- Mudou uma função do site: conferir a Ajuda, e Termos/Privacidade se tocar em dados.
- As 11 páginas públicas aparecem sem ".html" (`/ajuda`), mas o arquivo e os links de dentro têm. Comparar nome de página por `location.pathname`: pôr o ".html" de volta antes (como em firebase.js e menu.js). Página pública nova: bloco no `<head>`, `PUBLICAS` (sw.js) e `INFO` (rede-app.js).
- `t-seo` tem itens velhos que já falhavam.
