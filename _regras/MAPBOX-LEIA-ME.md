# Mapbox: mapa e rotas

**Falta ligar:** o GitHub barra o envio do token (acha que é segredo) até o dono liberar no aviso dele. Depois, colar em `mapa-config.js`
(`mapboxToken`) e rodar `versoes.py`. Enquanto está vazio, tudo segue no OpenStreetMap.

O desenho do mapa e as rotas usam o Mapbox (`mapa-config.js`, o único lugar que decide). Se ele recusar, sair do ar
ou a cota acabar, o mapa volta sozinho para o OpenStreetMap e as rotas para o OSRM, por 30 minutos em cada sessão.

- **Busca de endereço:** continua no Nominatim. A busca grátis do Mapbox proíbe guardar o resultado, e nós guardamos o ponto (negócios,
  corridas, publicações, mensagens). A que pode guardar custa US$ 5 por mil, sem parte grátis. Rever antes de abrir ao público.
- **Cartões de mapa do chat no app:** continuam no OpenStreetMap (o APK só aceita as imagens dele: `MsgMidia.enderecoOk`).
- **Testes e cópias locais:** não usam o Mapbox (só `helpfloripa.com.br`). Para ver de verdade: `VERDADE=1 TOKEN=pk... node t-mapbox.mjs fotos`.

## A chave de hoje
É o **token público padrão** da conta `uni-lux`, **sem cartão**. Sem cartão o Mapbox não cobra: só limita o uso. Esse token não aceita
restrição de endereço, e o Mapbox só deixa criar um restrito com cartão cadastrado.

## ANTES de abrir ao público, ou no dia em que cadastrar um cartão (nesta ordem, tudo de uma vez)
O Mapbox **não tem limite de gasto**: com cartão, o que passar da parte grátis é cobrado.
1. **(você)** Cadastrar o cartão.
2. **(você)** Tokens → Criar um token: nome `Help Floripa`, só escopos públicos, restrições de URL `https://helpfloripa.com.br` e
   `https://www.helpfloripa.com.br`. Mandar o `pk.` para o Claude. **Nunca** mandar um `sk.`.
3. **(Claude)** Trocar em `mapa-config.js`, rodar `versoes.py`, publicar e conferir no navegador e no app.
4. **(você)** Logo depois, tocar em **Atualizar** no token padrão: o antigo para de funcionar e ninguém gasta por ele.
5. **(você)** Ligar os avisos de uso por e-mail na conta.

## Custos (página de preços deles, 02/01/2027; conferir no painel)
| Serviço | Sem cartão/mês | Grátis com cartão/mês | Depois |
|---|---|---|---|
| Quadrados do mapa (Static Tiles; cobra por quadrado, não por abertura) | 20 mil | 200 mil | US$ 0,50 por mil |
| Rotas (Directions) | 10 mil | 100 mil | US$ 2 por mil |

A marca do Mapbox e o crédito no canto do mapa são exigidos por eles: não tirar.
