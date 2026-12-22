Help Floripa
Portal que reúne profissionais, delivery, produtos e imóveis de Florianópolis em um só lugar.
🔗 helpfloripa.com.br
Categorias
Serviços — profissionais de confiança para diversos tipos de serviço
Lanches e Delivery — comidas e bebidas com entrega
Shopping e Produtos — marketplace de produtos de diferentes lojas
Aluguéis e Imóveis — casas, apartamentos e imóveis comerciais
Tecnologias
HTML, CSS e JavaScript puros (sem etapa de build), app instalável (PWA) e app Android (Capacitor + ligações nativas)
Firebase: Authentication, Firestore, Storage, Cloud Functions, Cloud Messaging e App Check
Hospedagem via GitHub Pages
Estrutura
├── *.html / *.js / *.css   páginas e módulos do site (na raiz)
├── functions/              Cloud Functions (planos, pagamento, pedidos, corridas, moderação, notificações...)
├── firestore.rules         regras do Firestore (a fonte, com comentários)
├── storage.rules           regras do Storage
├── _regras/                versão das regras que é publicada e os passo a passo (LEIA-ME)
├── _testes/                testes no emulador do Firebase (veja _testes/README.md)
├── app-android/            app do Android
├── scripts/                geradores e tarefas de manutenção
└── .github/workflows/      testes, app Android e tarefas diárias
Licença
Todos os direitos reservados. O código fica visível no GitHub, mas não é de uso livre: não pode ser copiado, distribuído nem reutilizado sem autorização.
