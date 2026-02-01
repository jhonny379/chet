const app = document.getElementById('app');

let currentUser = null;
let token = localStorage.getItem('token');
let refreshInterval = null;
let pendingQuizPayload = null;
const quizState = {
    attempted: (() => { try { return localStorage.getItem('quizAttempted') === 'true'; } catch (_) { return false; } })(),
    passed: (() => { try { return localStorage.getItem('quizPassed') === 'true'; } catch (_) { return false; } })()
};
const quizQuestions = [
    { q: 'Qual é a frase exata da bandeira brasileira?', options: ['Ordem e Progresso','Liberdade, Igualdade e Fraternidade','Deus, Pátria e Família','Independência ou Morte'], correct: 0, traps: [2,3] },
    { q: 'Quem proclamou a Independência do Brasil em 7 de setembro de 1822?', options: ['Tiradentes','Dom Pedro I','Marechal Deodoro da Fonseca','Getúlio Vargas'], correct: 1, traps: [0,2,3] },
    { q: 'Qual é a data da Proclamação da República?', options: ['7 de setembro de 1822','15 de novembro de 1889','9 de janeiro de 1822','21 de abril de 1792'], correct: 1, traps: [0,2,3] },
    { q: 'Quem é o autor da letra do Hino Nacional Brasileiro?', options: ['Francisco Manuel da Silva','Joaquim Osório Duque Estrada','Dom Pedro I','Olavo Bilac'], correct: 1, traps: [0,2,3] },
    { q: 'Qual é a representação oficial das cores da bandeira brasileira atual (pós-1889)?', options: ['Verde = florestas, Amarelo = riquezas minerais, Azul = céu e Branco = paz','Verde = Casa de Bragança, Amarelo = Casa de Habsburgo','Verde = esperança, Amarelo = ouro, Azul = céu estrelado e Branco = pureza','As cores não têm significado oficial fixo, mas simbolizam a República'], correct: 3, traps: [0,2] },
    { q: 'Em que data ocorreu o "Dia do Fico"?', options: ['7 de setembro de 1822','9 de janeiro de 1822','15 de novembro de 1889','2 de dezembro de 1822'], correct: 1, traps: [0,2,3] },
    { q: 'Quem é o Patrono do Exército Brasileiro?', options: ['Marechal Deodoro da Fonseca','Duque de Caxias','Barão do Rio Branco','Almirante Tamandaré'], correct: 1, traps: [0] },
    { q: 'Qual é o lema da bandeira brasileira?', options: ['Pátria Amada Brasil','Ordem e Progresso','Ou ficar a Pátria livre','Independência ou Morte'], correct: 1, traps: [0,2,3] },
    { q: 'Quem compôs a música do Hino Nacional Brasileiro?', options: ['Joaquim Osório Duque Estrada','Francisco Manuel da Silva','Evaristo da Veiga','Dom Pedro I'], correct: 1, traps: [0,2,3] },
    { q: 'Qual foi o local exato do Grito do Ipiranga?', options: ['Margens do Rio Amazonas','Margens do Rio Ipiranga','Praça da República','Morro do Castelo'], correct: 1, traps: [0,2,3] },
    { q: 'Qual é a data do Dia da Bandeira?', options: ['7 de setembro','19 de novembro','15 de novembro','21 de abril'], correct: 1, traps: [0,2,3] },
    { q: 'A frase "Independência ou Morte" foi gritada por Dom Pedro I?', options: ['Sim, exatamente essas palavras no Ipiranga','Sim, mas em tom mais longo: "Brasileiros! Independência ou Morte!"','Não há registro histórico exato de que ele tenha dito exatamente isso','Sim, e virou o lema oficial da Independência'], correct: 2, traps: [0,1,4] },
    { q: 'Quantas estrelas tem a bandeira brasileira atualmente?', options: ['23','27','26','24'], correct: 1, traps: [0,3] },
    { q: 'Quem descobriu oficialmente o Brasil em 1500?', options: ['Vicente Yáñez Pinzón','Pedro Álvares Cabral','Cristóvão Colombo','Fernão de Magalhães'], correct: 1, traps: [0,2,3] },
    { q: 'Qual é o hino que Dom Pedro I ajudou a compor?', options: ['Hino Nacional Brasileiro','Hino da Independência','Hino à Bandeira','Hino da República'], correct: 1, traps: [0,2,3] },
    { q: 'Qual é o primeiro verso oficial do Hino Nacional (parte cantada)?', options: ['Ouviram do Ipiranga as margens plácidas','Independência ou Morte','Já podeis da Pátria filhos','Deitado eternamente em berço esplêndido'], correct: 0, traps: [1] },
    { q: 'Em que ano foi instituída a bandeira republicana atual?', options: ['1822','1889','1890','1971'], correct: 1, traps: [0,3] },
    { q: 'A bandeira brasileira foi inspirada diretamente na bandeira dos Estados Unidos?', options: ['Sim, a esfera azul e estrelas são cópia direta','Não, o losango e as cores são diferentes; só o formato celestial é similar','Sim, inclusive o número de estrelas era igual no início','Não, ela copia a bandeira imperial portuguesa'], correct: 1, traps: [0,2,3] },
    { q: 'Qual é o símbolo nacional que representa a República Federativa do Brasil?', options: ['Brasão de Armas','Selo Nacional','Bandeira Nacional','Hino Nacional'], correct: 0, traps: [2,3] },
    { q: 'Quem foi o primeiro presidente do Brasil após a Proclamação da República?', options: ['Prudente de Morais','Deodoro da Fonseca','Floriano Peixoto','Campos Sales'], correct: 1, traps: [0,3] },
    { q: 'A Independência do Brasil foi totalmente pacífica?', options: ['Sim, sem nenhuma batalha','Não, houve guerras de independência em várias regiões','Sim, Dom Pedro negociou tudo com Portugal','Não, mas só durou alguns meses'], correct: 1, traps: [0,2,3] },
    { q: 'Qual é o significado do globo azul com estrelas na bandeira?', options: ['Representa o céu do Rio de Janeiro na manhã de 15 de novembro de 1889','Representa o céu do Rio de Janeiro na noite de 15 de novembro de 1889','Representa o céu de Brasília na proclamação da República','Representa o céu visto de Portugal em 1500'], correct: 0, traps: [1,3] }
];

const motivationPhrases = [
    "Brasil acima de tudo, Deus acima de todos!",
    "Pátria amada, Brasil! Vamos em frente!",
    "Deus, pátria e família: nossa bandeira jamais será vermelha!",
    "O Brasil é nosso, e vamos defendê-lo com unhas e dentes!",
    "Liberdade ou morte: o povo brasileiro não se curva!",
    "Pelo Brasil de todos os brasileiros de bem!",
    "Força, patriotas! A vitória é nossa!",
    "Com fé em Deus e amor ao Brasil, nada nos para!",
    "Cidadão de bem levanta a cabeça e luta!",
    "Brasil livre, forte e soberano!",
    "Deus abençoe o Brasil e sua gente guerreira!",
    "Pela família, pela liberdade, pelo Brasil!",
    "Não temos medo: o povo unido jamais será vencido!",
    "Brasil acima de tudo: honra, pátria e família!",
    "Vamos unir o Brasil contra o comunismo e pela prosperidade!",
    "Com Deus no comando, o Brasil avança!",
    "Patriotas unidos, jamais serão derrotados!",
    "O Brasil é dos brasileiros: fora invasores e traidores!",
    "Fé, família e pátria: valores que não negociamos!",
    "Levante a bandeira verde-amarela e lute!",
    "O povo brasileiro é forte e não desiste nunca!",
    "Deus acima de tudo: Ele guia nosso caminho!",
    "Pela memória dos heróis, defendemos o Brasil!",
    "Liberdade sempre: sem amarras ideológicas!",
    "Brasil grande outra vez: com trabalho e fé!",
    "Somos milhões: o Brasil patriota acordou!",
    "Pátria amada, não te abandona quem te ama de verdade!",
    "Com coragem e fé, vencemos qualquer batalha!",
    "O Brasil não é dos corruptos: é do povo de bem!",
    "Deus, honra e pátria: nosso lema eterno!",
    "Patriota de verdade luta pelo futuro dos filhos!",
    "Força total: o Brasil merece o melhor!",
    "Bandeira verde-amarela no peito e no coração!",
    "Contra o socialismo, pela liberdade do povo!",
    "Brasil soberano: sem interferência externa!",
    "Com Deus e o povo, tudo é possível!",
    "Família forte, nação forte!",
    "Levante-se, patriota: a hora é agora!",
    "O Brasil volta ao trilho da prosperidade!",
    "Fé em Deus move montanhas e liberta nações!",
    "Pela inocência das crianças e pela família tradicional!",
    "Cidadãos de bem: o Brasil conta com vocês!",
    "Deus abençoa quem luta pelo bem comum!",
    "Pátria acima de partidos: Brasil em primeiro lugar!",
    "Somos guerreiros da liberdade!",
    "Brasil acima de tudo: orgulho de ser brasileiro!",
    "Com trabalho honesto e fé, o Brasil cresce!",
    "Não abaixamos a cabeça: resistimos!",
    "Pela memória dos nossos antepassados, lutamos!",
    "Deus guia os patriotas de coração puro!",
    "Liberdade de expressão: nosso direito sagrado!",
    "O povo armado é povo livre!",
    "Brasil forte: com valores cristãos e família unida!",
    "Contra a inversão de valores: pela moral e bons costumes!",
    "Patriotas: uni-vos pela nação!",
    "O Brasil é grande porque tem gente como você!",
    "Fé, luta e vitória: o caminho do patriota!",
    "Pátria amada: defendemos com a vida se preciso!",
    "Deus no comando, Brasil no rumo certo!",
    "Somos a direita que ama o Brasil de verdade!",
    "Coragem não falta ao povo brasileiro!",
    "Pela soberania nacional: sempre!",
    "Família em primeiro lugar: o resto vem depois!",
    "Brasil livre do comunismo: para sempre!",
    "Com Deus e patriotismo, o futuro é nosso!",
    "Levante a voz: o Brasil precisa de você!",
    "Honra, pátria e família: inegociáveis!",
    "O povo patriota não se rende!",
    "Deus abençoe cada brasileiro que luta!",
    "Pela bandeira que jamais será vermelha!",
    "Trabalho, fé e liberdade: fórmula do sucesso!",
    "Patriotas: o Brasil renasce com vocês!",
    "Contra a corrupção: pela honestidade!",
    "Brasil soberano e próspero: nosso sonho!",
    "Com coragem, mudamos a história!",
    "Deus, pátria, família: viva o Brasil!",
    "O povo de bem vence no final!",
    "Liberdade é conquistada na luta diária!",
    "Pela nação cristã e conservadora!",
    "Brasil acima de tudo: orgulho nacional!",
    "Somos invencíveis quando unidos!",
    "Fé move o patriota verdadeiro!",
    "Pátria amada: lutamos por ela!",
    "Contra ideologias nefastas: pela verdade!",
    "O Brasil merece líderes patriotas!",
    "Família protegida, nação segura!",
    "Deus guia nossos passos rumo à vitória!",
    "Patriota não desiste: persiste!",
    "Brasil grande: com valores eternos!",
    "Pela liberdade de ir e vir sem medo!",
    "Cidadão de bem: orgulho do Brasil!",
    "Com Deus no coração, o Brasil avança!",
    "Pátria acima de interesses pessoais!",
    "Somos a resistência patriota!",
    "Liberdade, prosperidade e fé!",
    "O povo brasileiro é guerreiro!",
    "Deus acima de todos: sempre!",
    "Pela memória dos heróis nacionais!",
    "Brasil livre e soberano: nosso direito!",
    "Patriotas: a luta continua!",
    "Família forte faz nação forte!",
    "Com fé e trabalho, vencemos!",
    "Contra o politicamente correto: pela verdade!",
    "Brasil acima de tudo: lema eterno!",
    "O povo acordou: não volta atrás!",
    "Deus abençoa a nação patriota!",
    "Pela soberania e honra do Brasil!",
    "Coragem patriota: inspire o mundo!",
    "Liberdade conquistada com suor e fé!",
    "Pátria amada: defendemos com orgulho!",
    "Somos milhões de brasileiros de bem!",
    "Deus, família e Brasil: nosso compromisso!",
    "Orgulho de ser brasileiro de verdade!",
    "Verde e amarelo no coração e na alma!",
    "Tradição e fé constroem o futuro!",
    "Patriotas protegem o que é sagrado!",
    "Brasil forte, povo forte!",
    "Sem medo, com Deus e coragem!",
    "O bem prevalece no Brasil!",
    "Esperança e trabalho pelo nosso país!",
    "Patriotismo que transforma realidades!",
    "Família, liberdade, Brasil!",
    "Erga a bandeira e siga em frente!",
    "Honestidade guia o patriota!",
    "Unidos pela verdade e pela pátria!",
    "Povo livre, Brasil livre!",
    "Coração brasileiro, fé inabalável!",
    "Por nossos filhos e nosso futuro!",
    "Brasil que honra seus símbolos!",
    "Vitória dos que não desistem!",
    "Brasil é fé, força e liberdade!",
    "História de coragem e patriotismo!",
    "Nossa bandeira jamais será vermelha!",
    "Avante, patriotas do Brasil!",
    "Liberdade é nosso destino!",
    "Soberania é nossa prioridade!",
    "Real patriota defende sua terra!",
    "Brasil cristão e conservador!",
    "Com Deus, venceremos sempre!",
    "Brasil unido pela liberdade!",
    "Patriotas constroem um grande Brasil!",
    "Alma brasileira, espírito de luta!",
    "Brasil de bem, Brasil de fé!",
    "Honra ao verde e amarelo!",
    "Pátria livre, povo feliz!",
    "Viva a família brasileira!",
    "Pelo futuro que sonhamos!",
    "Brasil em primeiro lugar sempre!",
    "Não recuamos: avançamos!",
    "Fé que guia a nação!",
    "Brasil acima de tudo, sempre!"
];
// --- API Helpers ---
async function apiRequest(endpoint, method = 'GET', body = null, isFormData = false) {
    const headers = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;
    if (!isFormData) headers['Content-Type'] = 'application/json';

    const options = { method, headers };
    if (body) options.body = isFormData ? body : JSON.stringify(body);

    const response = await fetch(endpoint, options);
    if (response.status === 401 || response.status === 403) {
        logout();
        return null;
    }
    return response;
}

// --- Views ---

async function renderLogin() {
    if (!quizState.attempted) return renderGateToQuiz();
    const analysisPending = (() => { try { return localStorage.getItem('analysisPending') === 'true'; } catch (_) { return false; } })();
    const registeredEmail = (() => { try { return localStorage.getItem('registeredEmail'); } catch (_) { return null; } })();
    if (analysisPending) return renderPendingAccess();
    if (registeredEmail) {
        try {
            const res = await fetch(`/api/status?email=${encodeURIComponent(registeredEmail)}`);
            const data = await res.json();
            if (!data.approved) return renderPendingAccess();
        } catch (_) {
            return renderPendingAccess();
        }
    } else {
        return renderGateToQuiz();
    }
    if (refreshInterval) clearInterval(refreshInterval);
    app.innerHTML = `
        <div class="flex flex-col h-full bg-green-50 animate__animated animate__fadeIn page-transition relative overflow-hidden">
            <div class="flex-grow flex flex-col items-center justify-center p-8 text-center z-10">
                <div class="w-28 h-28 bg-white rounded-full overflow-hidden mb-6 animate__animated animate__zoomIn">
                    <img src="bandeira.png" loading="eager" alt="Acorda Brasil" class="w-full h-full object-cover" onerror="this.src='https://flagcdn.com/w320/br.png'">
                </div>
                <h1 class="text-3xl font-black text-white mb-1">ACORDA BRASIL</h1>
                <p class="text-white text-opacity-90 text-sm mb-3 font-medium">A Comunidade da Liberdade</p>
                <div class="mb-8">
                    <span class="inline-block bg-white/15 text-white text-xs px-4 py-2 rounded-full backdrop-blur-sm font-semibold">
                        Canal Oficial • Criptografia avançada • Servidores dedicados de alta segurança
                    </span>
                </div>
                <div class="w-full bg-white rounded-3xl p-8 text-gray-800 animate__animated animate__slideInUp">
                    <form id="loginForm" class="space-y-6">
                        <div class="relative">
                            <input type="email" id="email" class="floating-input block w-full px-2 py-3 text-lg focus:outline-none transition-colors peer placeholder-transparent" placeholder="Email" required>
                            <label for="email" class="absolute left-2 top-3 text-gray-400 text-base transition-all peer-placeholder-shown:text-base peer-placeholder-shown:top-3 peer-focus:-top-3 peer-focus:text-xs peer-focus:text-brazil-green">Email</label>
                        </div>
                        <div class="relative">
                            <input type="password" id="password" class="floating-input block w-full px-2 py-3 text-lg focus:outline-none transition-colors peer placeholder-transparent" placeholder="Senha" required>
                            <label for="password" class="absolute left-2 top-3 text-gray-400 text-base transition-all peer-placeholder-shown:text-base peer-placeholder-shown:top-3 peer-focus:-top-3 peer-focus:text-xs peer-focus:text-brazil-green">Senha</label>
                        </div>
                        <p class="text-[11px] text-gray-500">Use senha com letras, números e o caractere @</p>
                        <button type="submit" class="w-full bg-brazil-blue text-white font-bold py-4 px-4 rounded-xl transition transform active:scale-95 uppercase tracking-wide text-sm mt-4">Entrar com Segurança</button>
                    </form>
                </div>
            </div>
            <div class="p-5 text-center text-[10px] text-white/60 font-medium">
                DEUS &bull; PÁTRIA &bull; FAMÍLIA &bull; LIBERDADE
            </div>
            ${bottomNavHtml('login')}
        </div>
    `;
    document.getElementById('loginForm').addEventListener('submit', handleLogin);
    attachBottomNav();
}

function renderGateToQuiz() {
    app.innerHTML = `
        <div class="flex flex-col h-full bg-green-50 animate__animated animate__fadeIn page-transition relative overflow-hidden">
            <div class="flex-grow p-8 flex items-center justify-center text-center">
                <div class="max-w-[480px] mx-auto">
                    <div class="w-24 h-24 mx-auto rounded-full overflow-hidden">
                        <img src="bandeira.png" alt="Bandeira" class="w-full h-full object-cover" onerror="this.src='https://flagcdn.com/w320/br.png'">
                    </div>
                    <h2 class="text-2xl font-black text-brazil-blue mt-4">Acesso à Comunidade</h2>
                    <p class="text-gray-700 mt-2 text-sm">Para liberar o acesso, responda o questionário de patriota.</p>
                    <div class="mt-6">
                        <button id="goQuiz" class="w-full bg-brazil-yellow text-brazil-blue font-black py-3 rounded-xl active:scale-95">Responder Questionário</button>
                    </div>
                </div>
            </div>
            <div class="p-5 text-center text-[10px] text-white/60 font-medium">
                DEUS • PÁTRIA • FAMÍLIA • LIBERDADE
            </div>
            ${bottomNavHtml('quiz')}
        </div>
    `;
    const btn = document.getElementById('goQuiz');
    if (btn) btn.addEventListener('click', (e) => { e.preventDefault(); renderQuiz(); });
    attachBottomNav();
}

function renderPendingAccess() {
    app.innerHTML = `
        <div class="flex flex-col h-full bg-green-50 animate__animated animate__fadeIn page-transition relative overflow-hidden">
            <div class="flex-grow p-8 flex items-center justify-center text-center">
                <div class="max-w-[480px] mx-auto">
                    <div class="w-24 h-24 mx-auto rounded-full overflow-hidden">
                        <img src="bandeira.png" alt="Bandeira" class="w-full h-full object-cover" onerror="this.src='https://flagcdn.com/w320/br.png'">
                    </div>
                    <h2 class="text-2xl font-black text-brazil-blue mt-4">Acesso em Processamento</h2>
                    <p class="text-gray-700 mt-2 text-sm">Aguarde, estamos analisando seus dados para liberar seu acesso.</p>
                </div>
            </div>
            <div class="p-5 text-center text-[10px] text-white/60 font-medium">
                DEUS • PÁTRIA • FAMÍLIA • LIBERDADE
            </div>
            ${motivationTickerHtml()}
        </div>
    `;
}
function renderRegister() {
    if (!quizState.attempted) return renderGateToQuiz();
    const registeredOnce = (() => { try { return localStorage.getItem('registeredOnce') === 'true'; } catch (_) { return false; } })();
    const analysisPending = (() => { try { return localStorage.getItem('analysisPending') === 'true'; } catch (_) { return false; } })();
    if (registeredOnce) {
        if (analysisPending) return renderAnalyzing(false);
        return renderLogin();
    }
    app.innerHTML = `
        <div class="flex flex-col h-full bg-green-50 animate__animated animate__fadeInRight page-transition">
            <!-- Header App-like -->
            <div class="bg-brazil-blue pt-12 pb-6 px-6 text-white flex items-center rounded-b-[2rem] z-20 relative overflow-hidden">
                <div class="absolute top-0 right-0 w-32 h-32 bg-white opacity-5 rounded-full -mr-10 -mt-10"></div>
                <button id="backToLogin" class="mr-4 p-2 rounded-full hover:bg-white/10 transition active:scale-90">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2.5" stroke="currentColor" class="w-6 h-6">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
                    </svg>
                </button>
                <h2 class="text-xl font-bold tracking-wide">Nova Conta</h2>
            </div>

            <div class="flex-grow p-8 flex flex-col items-center overflow-y-auto scrollable-content">
                <div class="w-full mb-4">
                    <div class="bg-brazil-green text-white rounded-2xl px-4 py-3 text-xs font-bold text-center">
                        Para ter acesso à comunidade dos patriotas, preencha o formulário abaixo.
                    </div>
                </div>
                
                <form id="registerForm" class="w-full space-y-7">
                    <!-- Foto Upload Preview -->
                    <div class="flex flex-col items-center mb-6">
                        <label for="regPhoto" class="cursor-pointer group relative">
                            <!-- Círculo externo para destaque -->
                            <div class="w-32 h-32 rounded-full bg-brazil-yellow p-1 animate__animated animate__pulse animate__infinite animate__slow">
                                <div class="w-full h-full rounded-full overflow-hidden bg-white relative">
                                    <img id="photoPreview" src="bandeira.png" loading="eager" alt="Selecionar Foto" class="w-full h-full object-cover" onerror="this.src='https://flagcdn.com/w320/br.png'">
                                    
                                    <!-- Overlay "Alterar" -->
                                    <div class="absolute inset-0 bg-black bg-opacity-30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition duration-300">
                                        <span class="text-white text-xs font-bold uppercase tracking-wider">Alterar</span>
                                    </div>
                                </div>
                            </div>
                            
                            <!-- Ícone de Câmera Flutuante -->
                            <div class="absolute bottom-1 right-1 bg-brazil-green text-white p-2 rounded-full transform group-hover:scale-110 transition">
                                <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                                </svg>
                            </div>
                        </label>
                        <input type="file" id="regPhoto" accept="image/*" class="hidden">
                        <p class="text-sm font-bold text-brazil-blue mt-4 uppercase tracking-wide">Toque na bandeira para adicionar sua foto</p>
                    </div>

                    <div class="relative">
                        <input type="text" id="regName" class="floating-input block w-full px-2 py-3 text-lg focus:outline-none transition-colors peer placeholder-transparent" placeholder="Nome" required>
                        <label for="regName" class="absolute left-2 top-3 text-gray-400 text-base transition-all peer-placeholder-shown:text-base peer-placeholder-shown:top-3 peer-focus:-top-3 peer-focus:text-xs peer-focus:text-brazil-green">Nome Completo</label>
                    </div>
                    <div class="relative">
                        <input type="email" id="regEmail" class="floating-input block w-full px-2 py-3 text-lg focus:outline-none transition-colors peer placeholder-transparent" placeholder="Email" required>
                        <label for="regEmail" class="absolute left-2 top-3 text-gray-400 text-base transition-all peer-placeholder-shown:text-base peer-placeholder-shown:top-3 peer-focus:-top-3 peer-focus:text-xs peer-focus:text-brazil-green">Email</label>
                    </div>
                    <div class="relative">
                        <input type="password" id="regPassword" class="floating-input block w-full px-2 py-3 text-lg focus:outline-none transition-colors peer placeholder-transparent" placeholder="Senha" required autocomplete="new-password" pattern="(?=.*[A-Za-z])(?=.*\\d)(?=.*@).{8,}" title="Mínimo 8 caracteres, com letras, números e o caractere @">
                        <label for="regPassword" class="absolute left-2 top-3 text-gray-400 text-base transition-all peer-placeholder-shown:text-base peer-placeholder-shown:top-3 peer-focus:-top-3 peer-focus:text-xs peer-focus:text-brazil-green">Senha</label>
                    </div>
                    <p class="text-[11px] text-gray-500">A senha deve ter letras, números e @ (mín. 8 caracteres)</p>

                    <div class="pt-4">
                        <button type="submit" class="w-full bg-brazil-yellow text-brazil-blue font-black py-4 px-4 rounded-xl transition transform active:scale-95 text-sm uppercase tracking-wider">Confirmar Cadastro</button>
                    </div>
                </form>
            </div>
            ${bottomNavHtml('register')}
        </div>
    `;

    // Preview Handler
    const photoInput = document.getElementById('regPhoto');
    const photoPreview = document.getElementById('photoPreview');
    
    photoInput.addEventListener('change', function(e) {
        if (e.target.files && e.target.files[0]) {
            const reader = new FileReader();
            reader.onload = function(e) {
                photoPreview.src = e.target.result;
            }
            reader.readAsDataURL(e.target.files[0]);
        }
    });

    document.getElementById('registerForm').addEventListener('submit', handleRegister);
    document.getElementById('backToLogin').addEventListener('click', (e) => {
        e.preventDefault();
        try { localStorage.setItem('view', 'login'); } catch (_) {}
        renderLogin();
    });
    attachBottomNav();
}

function renderQuiz() {
    if (refreshInterval) clearInterval(refreshInterval);
    const locked = quizState.attempted && !quizState.passed;
    const quizHtml = quizQuestions.map((item, idx) => {
        const letters = ['A','B','C','D'];
        const opts = item.options.map((opt, i) => `
            <label class="flex items-start gap-2 p-3 rounded-xl bg-white transition cursor-pointer">
                <input type="radio" name="q${idx}" value="${i}" class="mt-1.5">
                <span class="text-sm"><b>${letters[i]})</b> ${opt}</span>
            </label>
        `).join('');
        return `
            <div class="mb-5">
                <p class="font-bold text-brazil-blue mb-2">${idx+1}. ${item.q}</p>
                <div class="grid gap-2">${opts}</div>
            </div>
        `;
    }).join('');
    app.innerHTML = `
        <div class="flex flex-col h-full bg-green-50 animate__animated animate__fadeIn page-transition relative overflow-hidden">
            <div class="flex-grow p-6 overflow-y-auto scrollable-content z-10">
                <div class="max-w-[480px] mx-auto">
                    <div class="text-center mb-6">
                        <div class="w-24 h-24 mx-auto rounded-full overflow-hidden">
                            <img src="bandeira.png" alt="Bandeira" class="w-full h-full object-cover" onerror="this.src='https://flagcdn.com/w320/br.png'">
                        </div>
                        <h2 class="text-2xl font-black text-white mt-4">Questionário: Você é um Verdadeiro Patriota Brasileiro?</h2>
                        <p class="text-white text-opacity-90 mt-1 text-sm">Teste único. Só passa quem acerta todas as 22 perguntas.</p>
                        <p class="text-white text-opacity-90 mt-1 text-xs">Há 7 pegadinhas. Se cair em uma, você não passa.</p>
                        <p id="quizTimer" class="text-brazil-yellow font-black mt-1 text-sm">Tempo restante: 10:00</p>
                    </div>
                    <div class="bg-white rounded-3xl p-6">
                        <form id="quizForm" class="space-y-4">
                            <div class="text-center text-brazil-green font-bold text-xs">Aviso: Só para verdadeiros patriotas.</div>
                            ${quizHtml}
                            <div class="mt-4 space-y-3">
                                <div>
                                    <label class="block text-sm font-semibold text-brazil-blue mb-1">Por que você apoia o Bolsonaro?</label>
                                    <textarea id="reasonBolsonaro" class="w-full rounded-xl bg-gray-50 p-3 text-sm outline-none" rows="3" maxlength="500" minlength="30" required></textarea>
                                </div>
                                <div>
                                    <label class="block text-sm font-semibold text-brazil-blue mb-1">O que é ser um patriota para você?</label>
                                    <textarea id="meaningPatriot" class="w-full rounded-xl bg-gray-50 p-3 text-sm outline-none" rows="3" maxlength="500" minlength="30" required></textarea>
                                </div>
                            </div>
                            <div class="mt-4">
                                <label class="flex items-center gap-2">
                                    <input type="checkbox" id="agree">
                                    <span class="text-sm text-gray-700">Eu li e concordo com o regulamento para continuar</span>
                                </label>
                            </div>
                            <div class="mt-6">
                                <button type="submit" class="w-full bg-brazil-yellow text-brazil-blue font-black py-3 rounded-xl active:scale-95">Enviar e Validar</button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
            <div class="p-5 text-center text-[10px] text-white/60 font-medium">
                DEUS • PÁTRIA • FAMÍLIA • LIBERDADE
            </div>
            ${minCharsNoticeHtml()}
            ${bottomNavHtml('quiz')}
        </div>
    `;
    const form = document.getElementById('quizForm');
    if (!form) return;
    const timerEl = document.getElementById('quizTimer');
    let timeLeft = 600;
    refreshInterval = setInterval(() => {
        timeLeft--;
        if (timerEl) {
            const m = String(Math.floor(timeLeft / 60)).padStart(2, '0');
            const s = String(timeLeft % 60).padStart(2, '0');
            timerEl.textContent = 'Tempo restante: ' + m + ':' + s;
        }
        if (timeLeft <= 0) {
            clearInterval(refreshInterval);
            refreshInterval = null;
            const inputs = form.querySelectorAll('input, textarea, button');
            inputs.forEach(el => el.disabled = true);
            form.dispatchEvent(new Event('submit'));
        }
    }, 1000);
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (refreshInterval) {
            clearInterval(refreshInterval);
            refreshInterval = null;
        }
        const agree = document.getElementById('agree').checked;
        const reason = document.getElementById('reasonBolsonaro').value.trim();
        const meaning = document.getElementById('meaningPatriot').value.trim();
        let correct = 0;
        let trapsHit = 0;
        const answers = [];
        quizQuestions.forEach((item, idx) => {
            const sel = form.querySelector(`input[name="q${idx}"]:checked`);
            const val = sel ? parseInt(sel.value) : -1;
            answers.push(val);
            if (val === item.correct) correct++;
            if (item.traps && item.traps.includes(val)) trapsHit++;
        });
        try { localStorage.setItem('quizAttempted', 'true'); } catch (_) {}
        const passed = agree && correct === quizQuestions.length && trapsHit === 0 && reason.length >= 30 && meaning.length >= 30;
        try { localStorage.setItem('quizPassed', passed ? 'true' : 'false'); } catch (_) {}
        quizState.passed = passed;
        quizState.attempted = true;
        pendingQuizPayload = { answers, correct_count: correct, traps_hit: trapsHit, reason, meaning, agree, passed };
        renderQuizResult(passed);
    });
    attachBottomNav();
}

function renderQuizResult(passed) {
    const title = passed ? 'Questionário concluído com sucesso' : 'Avaliação registrada';
    const desc = passed 
        ? 'Para prosseguir, conclua seu cadastro para análise e aprovação do acesso.' 
        : 'Você será notificado assim que concluirmos.';
    app.innerHTML = `
        <div class="flex flex-col h-full bg-green-50 animate__animated animate__fadeIn page-transition relative overflow-hidden">
            ${trustBannerHtml()}
            <div class="flex-grow p-6 flex items-center justify-center text-center">
                <div>
                    ${passed 
                        ? `<div class="w-24 h-24 mx-auto rounded-full bg-brazil-green flex items-center justify-center">
                               <svg xmlns="http://www.w3.org/2000/svg" class="w-12 h-12 text-white" viewBox="0 0 24 24" fill="currentColor"><path d="M9 12.75l-2.25-2.25-1.5 1.5L9 15.75l9-9-1.5-1.5z"/></svg>
                           </div>`
                        : `<div class="w-24 h-24 mx-auto rounded-full bg-brazil-blue flex items-center justify-center">
                               <svg xmlns="http://www.w3.org/2000/svg" class="w-12 h-12 text-white" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 100 20 10 10 0 000-20zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>
                           </div>`}
                    <h2 class="text-2xl font-black text-brazil-blue mt-4">${title}</h2>
                    <p class="text-gray-700 mt-2 text-sm">${desc}</p>
                    ${passed ? `
                    <div class="mt-6">
                        <button id="proceedRegister" class="bg-brazil-yellow text-brazil-blue font-black px-5 py-3 rounded-xl text-sm active:scale-95">
                            Concluir Cadastro para Análise
                        </button>
                    </div>` : ''}
                    <div class="mt-6 grid grid-cols-3 gap-2 max-w-xs mx-auto">
                        <span class="bg-white text-brazil-blue text-[10px] px-2 py-1 rounded-full font-bold tracking-wider">Canal Oficial</span>
                        <span class="bg-white text-brazil-blue text-[10px] px-2 py-1 rounded-full font-bold tracking-wider">Segurança verificada</span>
                        <span class="bg-white text-brazil-blue text-[10px] px-2 py-1 rounded-full font-bold tracking-wider">Dados protegidos</span>
                    </div>
                </div>
            </div>
            <div class="p-5 text-center text-[10px] text-gray-500 font-medium">
                DEUS • PÁTRIA • FAMÍLIA • LIBERDADE
            </div>
        ${postAnalysisNoticeHtml()}
        </div>
    `;
    if (passed) {
        const btn = document.getElementById('proceedRegister');
        if (btn) btn.addEventListener('click', (e) => { e.preventDefault(); renderRegister(); });
    }
}

function renderAnalyzing(passed) {
    if (refreshInterval) clearInterval(refreshInterval);
    app.innerHTML = `
        <div class="flex flex-col h-full bg-green-50 animate__animated animate__fadeIn page-transition relative overflow-hidden">
            <div class="flex-grow p-8 flex items-center justify-center text-center">
                <div class="max-w-[480px] mx-auto">
                    <div class="w-24 h-24 mx-auto rounded-full overflow-hidden animate__animated animate__pulse animate__infinite">
                        <img src="bandeira.png" alt="Analisando" class="w-full h-full object-cover" onerror="this.src='https://flagcdn.com/w320/br.png'">
                    </div>
                    <h2 class="text-2xl font-black text-brazil-blue mt-4">Análise de Patriotismo em Andamento</h2>
                    <p class="text-gray-700 mt-2 text-sm">Aguarde, estamos analisando se você é um patriota.</p>
                    <p class="text-gray-700 mt-1 text-xs">Você será avisado assim que finalizarmos. Uma notificação chegará para você.</p>
                    <div class="mt-6">
                        <div class="w-full bg-gray-200 rounded-full h-3">
                            <div id="analysisBar" class="bg-brazil-green h-3 rounded-full" style="width:0%"></div>
                        </div>
                        <div id="analysisText" class="text-brazil-green mt-2 text-xs font-bold">Aguarde, estamos analisando…</div>
                    </div>
                </div>
            </div>
            <div class="p-5 text-center text-[10px] text-white/60 font-medium">
                DEUS • PÁTRIA • FAMÍLIA • LIBERDADE
            </div>
            ${motivationTickerHtml()}
        </div>
    `;
    const bar = document.getElementById('analysisBar');
    const text = document.getElementById('analysisText');
    const ticker = document.getElementById('tickerText');
    let elapsed = 0;
    const duration = 420000;
    const step = 100;
    const interval = setInterval(() => {
        elapsed += step;
        const pct = Math.min(100, Math.floor((elapsed / duration) * 100));
        if (bar) bar.style.width = pct + '%';
        if (text) {
            if (pct < 33) text.textContent = 'Validando respostas e perfil…';
            else if (pct < 66) text.textContent = 'Conferindo integridade e sinais de patriotismo…';
            else text.textContent = 'Finalizando análise e preparando sua notificação…';
        }
        if (ticker) {
            const idx = Math.floor(elapsed / 7000) % motivationPhrases.length;
            ticker.textContent = motivationPhrases[idx];
        }
        if (elapsed >= duration) {
            clearInterval(interval);
            try { localStorage.setItem('postAnalysisNotice', 'true'); } catch (_) {}
            try { localStorage.removeItem('analysisPending'); } catch (_) {}
            if (pendingQuizPayload) {
                apiRequest('/api/quiz', 'POST', pendingQuizPayload).catch(() => {});
                pendingQuizPayload = null;
            }
            renderQuizResult(passed);
        }
    }, step);
}

function postAnalysisNoticeHtml() {
    const flag = (() => { try { return localStorage.getItem('postAnalysisNotice') === 'true'; } catch (_) { return false; } })();
    if (!flag) return '';
    try { localStorage.removeItem('postAnalysisNotice'); } catch (_) {}
    return `
        <div class="fixed top-0 w-full max-w-[480px] left-1/2 -translate-x-1/2 z-30 p-4">
            <div class="bg-brazil-green text-white rounded-b-2xl px-5 py-3 text-sm font-bold text-center tracking-wide">
                Avaliação de patriotismo em andamento. Você será notificado assim que concluirmos.
            </div>
        </div>
    `;
}

function welcomeProcessingBannerHtml() {
    const pending = (() => { try { return localStorage.getItem('analysisPending') === 'true'; } catch (_) { return false; } })();
    if (!pending) return '';
    return `
        <div class="fixed top-0 w-full max-w-[480px] left-1/2 -translate-x-1/2 z-30 p-4">
            <div class="bg-brazil-blue text-white rounded-b-2xl px-5 py-3 text-sm font-bold text-center tracking-wide">
                Bem-vindos à Comunidade Oficial dos Patriotas. Seu acesso logo será liberado.
            </div>
        </div>
    `;
}

function trustBannerHtml() {
    return `
        <div class="fixed top-0 w-full max-w-[480px] left-1/2 -translate-x-1/2 z-20 pt-14 px-4">
            <div class="bg-brazil-green text-white rounded-b-2xl px-5 py-2 text-[11px] font-bold text-center tracking-wider">
                Canal Oficial Acorda Brasil • Segurança verificada • Dados protegidos
            </div>
        </div>
    `;
}

function minCharsNoticeHtml() {
    return `
        <div class="fixed bottom-0 w-full max-w-[480px] left-1/2 -translate-x-1/2 z-20 p-3">
            <div class="bg-brazil-green text-white rounded-t-2xl px-4 py-3 text-xs font-bold text-center">
                Para continuar, os textos devem ter pelo menos 30 caracteres.
            </div>
        </div>
    `;
}

function motivationTickerHtml() {
    return `
        <div class="w-full flex items-center justify-center px-4 py-3">
            <div class="bg-brazil-blue/90 text-white rounded-2xl px-5 py-3 text-[12px] font-bold text-center shadow-sm max-w-[480px]" id="tickerText">
                Brasil acima de tudo, Deus acima de todos!
            </div>
        </div>
    `;
}

function bottomNavHtml(current) {
    const active = 'text-brazil-blue font-bold';
    const inactive = 'text-gray-500';
    return `
        <div class="fixed bottom-0 w-full max-w-[480px] left-1/2 -translate-x-1/2 z-20 bg-white rounded-t-2xl shadow-sm">
            <div class="grid grid-cols-3 text-center py-2">
                <button id="navHome" class="flex flex-col items-center ${current==='login' ? active : inactive}">
                    <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" viewBox="0 0 24 24" fill="currentColor"><path d="M3 9.75L12 3l9 6.75V21a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1V9.75z"/></svg>
                    <span class="text-[10px] mt-1">Início</span>
                </button>
                <button id="navQuiz" class="flex flex-col items-center ${current==='quiz' ? active : inactive}">
                    <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 100 20 10 10 0 000-20zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>
                    <span class="text-[10px] mt-1">Teste</span>
                </button>
                <button id="navRegister" class="flex flex-col items-center ${current==='register' ? active : inactive}">
                    <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" viewBox="0 0 24 24" fill="currentColor"><path d="M12 12a5 5 0 100-10 5 5 0 000 10zm-7 9a7 7 0 0114 0H5z"/></svg>
                    <span class="text-[10px] mt-1">Conta</span>
                </button>
            </div>
        </div>
    `;
}

function attachBottomNav() {
    const h = document.getElementById('navHome');
    const q = document.getElementById('navQuiz');
    const r = document.getElementById('navRegister');
    if (h) h.addEventListener('click', (e) => { 
        e.preventDefault(); 
        if (!quizState.attempted) return renderGateToQuiz(); 
        renderLogin(); 
    });
    if (q) q.addEventListener('click', (e) => { e.preventDefault(); renderQuiz(); });
    if (r) r.addEventListener('click', (e) => { 
        e.preventDefault(); 
        if (!quizState.attempted) return renderGateToQuiz(); 
        renderLogin(); 
    });
}

function renderInitialLoading(next) {
    if (refreshInterval) clearInterval(refreshInterval);
    app.innerHTML = `
        <div class="flex flex-col h-full bg-green-50 animate__animated animate__fadeIn page-transition relative overflow-hidden">
            <div class="flex-grow p-8 flex items-center justify-center text-center">
                <div class="max-w-[480px] mx-auto">
                    <div class="w-24 h-24 mx-auto rounded-full overflow-hidden animate__animated animate__pulse animate__infinite">
                        <img src="bandeira.png" alt="Carregando" class="w-full h-full object-cover" onerror="this.src='https://flagcdn.com/w320/br.png'">
                    </div>
                    <h2 class="text-2xl font-black text-brazil-blue mt-4">Carregando</h2>
                    <p class="text-gray-700 mt-2 text-sm">Preparando sua experiência.</p>
                    <div class="mt-6">
                        <div class="w-full bg-gray-200 rounded-full h-3">
                            <div id="initialBar" class="bg-brazil-green h-3 rounded-full" style="width:0%"></div>
                        </div>
                        <div id="initialText" class="text-brazil-green mt-2 text-xs font-bold">Aguarde…</div>
                    </div>
                </div>
            </div>
            <div class="p-5 text-center text-[10px] text-white text-opacity-60 font-medium">
                DEUS • PÁTRIA • FAMÍLIA • LIBERDADE
            </div>
            ${postAnalysisNoticeHtml()}
            ${motivationTickerHtml()}
        </div>
    `;
    const bar = document.getElementById('initialBar');
    const text = document.getElementById('initialText');
    const ticker = document.getElementById('tickerText');
    let elapsed = 0;
    const duration = 47000;
    const step = 100;
    const interval = setInterval(() => {
        elapsed += step;
        const pct = Math.min(100, Math.floor((elapsed / duration) * 100));
        if (bar) bar.style.width = pct + '%';
        if (text) {
            if (pct < 25) text.textContent = 'Abrindo a comunidade…';
            else if (pct < 50) text.textContent = 'Conectando com segurança…';
            else if (pct < 75) text.textContent = 'Verificando integridade…';
            else text.textContent = 'Finalizando preparação…';
        }
        if (ticker) {
            const idx = Math.floor(elapsed / 7000) % motivationPhrases.length;
            ticker.textContent = motivationPhrases[idx];
        }
        if (elapsed >= duration) {
            clearInterval(interval);
            next();
        }
    }, step);
}

function renderChat() {
    app.innerHTML = `
        <div class="flex flex-col h-full bg-gray-50 animate__animated animate__fadeIn page-transition relative overflow-hidden">
            
            <!-- Imagem People (Fundo da Comunidade) -->
            <div class="community-bg"></div>

            <!-- Chat Header -->
            <div class="bg-brazil-blue pt-10 pb-4 px-4 text-white z-20 flex justify-between items-center rounded-b-3xl">
                <div class="flex items-center gap-3">
                    <div class="relative">
                        <img src="${currentUser.photo_url || 'https://ui-avatars.com/api/?name=' + currentUser.name}" class="w-12 h-12 rounded-full object-cover bg-white shadow">
                        <span class="absolute bottom-0 right-0 w-3.5 h-3.5 bg-brazil-green rounded-full shadow"></span>
                    </div>
                    <div>
                        <h3 class="font-bold leading-none text-base text-white tracking-wide">${currentUser.name}</h3>
                        <span class="text-xs text-brazil-yellow font-medium uppercase tracking-wider">Comunidade Oficial</span>
                    </div>
                </div>
                <button id="logoutBtn" class="bg-white/10 hover:bg-white/20 p-2 rounded-full transition text-white">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" class="w-6 h-6">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75" />
                    </svg>
                </button>
            </div>

            <!-- Messages Area -->
            <div id="messagesContainer" class="flex-grow p-4 overflow-y-auto scrollable-content space-y-3 z-10 pb-24">
                <div class="text-center my-6">
                    <span class="bg-brazil-green text-white text-[10px] px-3 py-1 rounded-full uppercase font-bold tracking-widest opacity-80">Hoje</span>
                </div>
                <div class="flex justify-center mt-10"><div class="rounded-full h-2 w-2 bg-brazil-blue animate-pulse"></div></div>
            </div>

            <!-- Input Area -->
            <div class="p-3 bg-white z-20 fixed bottom-0 w-full max-w-[480px] rounded-t-3xl">
                <form id="messageForm" class="flex gap-2 items-center px-1">
                    <input type="text" id="messageInput" class="flex-grow bg-gray-100 border-none rounded-full px-5 py-3.5 text-sm transition-all outline-none text-gray-700 font-medium placeholder-gray-400" placeholder="Escreva para a comunidade..." required autocomplete="off">
                    <button type="submit" class="bg-brazil-green text-white rounded-full w-12 h-12 flex items-center justify-center hover:bg-green-700 transition transform active:scale-90">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2.5" stroke="currentColor" class="w-5 h-5 ml-0.5">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" />
                        </svg>
                    </button>
                </form>
            </div>
            ${postAnalysisNoticeHtml()}
        </div>
    `;

    document.getElementById('logoutBtn').addEventListener('click', logout);
    document.getElementById('messageForm').addEventListener('submit', sendMessage);
    fetchMessages();
    refreshInterval = setInterval(fetchMessages, 3000);
}

// --- Handlers ---

async function handleRegister(e) {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    const originalText = btn.innerText;
    btn.innerText = 'CRIANDO...';
    btn.disabled = true;

    const formData = new FormData();
    formData.append('name', document.getElementById('regName').value);
    formData.append('email', document.getElementById('regEmail').value);
    formData.append('password', document.getElementById('regPassword').value);
    
    const photoFile = document.getElementById('regPhoto').files[0];
    if (photoFile) {
        formData.append('photo', photoFile);
    }
    // No else needed, backend handles missing photo (keeps null)

    try {
        const res = await apiRequest('/api/register', 'POST', formData, true);
        if (res.ok) {
            alert('Conta criada com sucesso!');
            try { 
                localStorage.setItem('registeredOnce', 'true'); 
                localStorage.setItem('analysisPending', 'true'); 
                localStorage.setItem('registeredEmail', document.getElementById('regEmail').value);
            } catch (_) {}
            if (pendingQuizPayload) {
                pendingQuizPayload.email = document.getElementById('regEmail').value;
                apiRequest('/api/quiz', 'POST', pendingQuizPayload).catch(() => {});
            }
            renderAnalyzing(false);
        } else {
            const data = await res.json();
            alert('Atenção: ' + data.error);
        }
    } catch (err) {
        console.error(err);
        alert('Erro de conexão. Verifique sua internet.');
    } finally {
        btn.innerText = originalText;
        btn.disabled = false;
    }
}

async function handleLogin(e) {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    const originalText = btn.innerText;
    btn.innerText = 'ACESSANDO...';
    btn.disabled = true;

    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;

    try {
        const res = await apiRequest('/api/login', 'POST', { email, password });
        if (res.ok) {
            const data = await res.json();
            token = data.token;
            currentUser = data.user;
            localStorage.setItem('token', token);
            localStorage.setItem('user', JSON.stringify(currentUser));
            renderChat();
        } else {
            const data = await res.json();
            alert('Acesso negado: ' + data.error);
        }
    } catch (err) {
        console.error(err);
        alert('Erro de conexão. Verifique sua internet.');
    } finally {
        btn.innerText = originalText;
        btn.disabled = false;
    }
}

async function sendMessage(e) {
    e.preventDefault();
    const input = document.getElementById('messageInput');
    const content = input.value;
    if (!content.trim()) return;

    input.value = ''; // Optimistic clear

    try {
        await apiRequest('/api/messages', 'POST', { content });
        fetchMessages(); // Refresh immediately
    } catch (err) {
        console.error(err);
        // Silent error for UX in chat
    }
}

async function fetchMessages() {
    try {
        const res = await apiRequest('/api/messages');
        if (!res) return;
        const messages = await res.json();
        
        const container = document.getElementById('messagesContainer');
        // Check if user is near bottom to auto-scroll
        const isNearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 150;

        container.innerHTML = messages.map(msg => {
            const isMe = msg.user_id === currentUser.id;
            const isBot = msg.is_bot === 1;
            
            // Cores do Brasil nos balões
            let bubbleClass = isMe 
                ? 'bg-brazil-blue text-white rounded-tr-none' 
                : (isBot 
                    ? 'bg-brazil-yellow text-blue-900 rounded-tl-none font-medium' 
                    : 'bg-white text-gray-800 rounded-tl-none');
            
            let alignClass = isMe ? 'justify-end' : 'justify-start';
            let timeColor = isMe ? 'text-blue-300' : 'text-gray-400';
            if(isBot) timeColor = 'text-yellow-800';
            
            const photo = msg.user_photo || `https://ui-avatars.com/api/?name=${msg.user_name}`;

            return `
                <div class="flex ${alignClass} animate__animated animate__fadeIn animate__faster">
                    <div class="flex max-w-[85%] ${isMe ? 'flex-row-reverse' : 'flex-row'} items-end gap-2">
                        <img src="${photo}" class="w-9 h-9 rounded-full object-cover bg-gray-200">
                        <div class="${bubbleClass} p-3.5 rounded-2xl relative text-[15px]">
                            ${!isMe ? `<p class="text-[11px] font-bold mb-1 opacity-90 ${isBot ? 'text-blue-900' : 'text-brazil-green'}">${msg.user_name} ${isBot ? '🤖' : ''}</p>` : ''}
                            <p class="leading-snug break-words font-normal">${msg.content}</p>
                            <span class="text-[10px] ${timeColor} block text-right mt-1 opacity-80 font-medium tracking-wide">${new Date(msg.created_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                        </div>
                    </div>
                </div>
            `;
        }).join('');

        if (isNearBottom) {
            container.scrollTop = container.scrollHeight;
        }
    } catch (err) {
        console.error('Erro ao buscar mensagens:', err);
    }
}

function logout() {
    token = null;
    currentUser = null;
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    try { localStorage.setItem('view', 'login'); } catch (_) {}
    if (refreshInterval) clearInterval(refreshInterval);
    renderLogin();
}

// Initialize
if (location.hash === '#admin') {
    renderAdmin();
} else if (token) {
    try {
        currentUser = JSON.parse(localStorage.getItem('user'));
        renderInitialLoading(() => renderChat());
    } catch (e) {
        logout();
    }
} else {
    if (!quizState.passed) {
        renderInitialLoading(() => renderQuiz());
    } else {
        const savedView = (() => { try { return localStorage.getItem('view'); } catch (_) { return null; } })();
        if (savedView === 'register') {
            renderInitialLoading(() => renderRegister());
        } else {
            renderInitialLoading(() => renderLogin());
        }
    }
}

function renderAdmin() {
    if (refreshInterval) clearInterval(refreshInterval);
    app.innerHTML = `
        <div class="flex flex-col h-full bg-green-50 animate__animated animate__fadeIn page-transition relative overflow-hidden">
            <div class="bg-brazil-blue pt-12 pb-6 px-6 text-white rounded-b-[2rem]">
                <h2 class="text-xl font-bold tracking-wide">Painel de Aprovação</h2>
                <p class="text-white/80 text-xs mt-1">Acesso direto, sem login. Atualiza automaticamente.</p>
            </div>
            <div class="flex-grow p-6 overflow-y-auto scrollable-content">
                <div id="adminList" class="space-y-4"></div>
                <div id="adminFeedback" class="mt-3 text-center text-sm font-bold"></div>
            </div>
        </div>
    `;
    function renderList(items) {
        const list = document.getElementById('adminList');
        list.innerHTML = items.map(it => {
            const q = it.quiz || {};
            const answers = (() => { try { return JSON.parse(q.answers || '{}'); } catch (_) { return {}; } })();
            return `
                <div class="bg-white rounded-2xl p-4 shadow-sm">
                    <div class="flex items-center gap-3">
                        <img src="${it.user.photo_url || 'https://ui-avatars.com/api/?name=' + it.user.name}" class="w-10 h-10 rounded-full object-cover bg-gray-200">
                        <div>
                            <div class="font-bold text-brazil-blue">${it.user.name}</div>
                            <div class="text-xs text-gray-600">${it.user.email}</div>
                        </div>
                    </div>
                    <div class="mt-3 grid grid-cols-2 gap-2 text-xs text-gray-700">
                        <div><b>Acertos:</b> ${q.correct_count ?? '-'}</div>
                        <div><b>Pegadinhas:</b> ${q.traps_hit ?? '-'}</div>
                        <div class="col-span-2"><b>Razão:</b> ${q.reason ?? '-'}</div>
                        <div class="col-span-2"><b>Significado:</b> ${q.meaning ?? '-'}</div>
                    </div>
                    <div class="mt-3 text-right">
                        <button class="approveBtn bg-brazil-green text-white px-4 py-2 rounded-xl text-xs font-bold" data-email="${it.user.email}">APROVAR</button>
                    </div>
                </div>
            `;
        }).join('') || `<div class="text-center text-sm text-gray-600">Nenhum usuário pendente.</div>`;
        list.querySelectorAll('.approveBtn').forEach(btn => {
            btn.addEventListener('click', () => {
                const email = btn.getAttribute('data-email');
                fetch('/api/admin/approve', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) })
                    .then(r => r.json()).then((resp) => {
                        const fb = document.getElementById('adminFeedback');
                        if (fb) {
                            fb.textContent = `Aprovado: ${email}`;
                            fb.className = 'mt-3 text-center text-sm font-bold text-brazil-green';
                        }
                        fetchPending();
                    }).catch(() => {
                        const fb = document.getElementById('adminFeedback');
                        if (fb) {
                            fb.textContent = `Falha ao aprovar: ${email}`;
                            fb.className = 'mt-3 text-center text-sm font-bold text-red-600';
                        }
                    });
            });
        });
    }
    function fetchPending() {
        fetch('/api/admin/pending').then(r => r.json()).then(renderList).catch(() => {
            const list = document.getElementById('adminList');
            if (list) list.innerHTML = `<div class="text-center text-sm text-red-600">Erro ao carregar pendentes.</div>`;
        });
    }
    fetchPending();
    refreshInterval = setInterval(fetchPending, 5000);
}
