
console.log("Meu Estoque iniciado!");

const loginScreen = document.getElementById("login-screen");
const app = document.getElementById("app");
const loginForm = document.getElementById("login-form");
const loginStatus = document.getElementById("login-status");

const campoPesquisa = document.getElementById("pesquisa-estoque");
const listaProdutos = document.getElementById("lista-produtos");
const estoqueStatus = document.getElementById("estoque-status");

const arquivoRelatorio = document.getElementById("arquivo-relatorio");
const nomeArquivo = document.getElementById("nome-relatorio");
const campoNome = document.getElementById("nome-novo-relatorio");
const campoData = document.getElementById("data-novo-relatorio");
const botaoSalvar = document.getElementById("salvar-relatorio");
const statusRelatorio = document.getElementById("comparacao-status");

const listaRelatorios = document.getElementById("lista-relatorios");
const totalRelatorios = document.getElementById("total-relatorios");
const pesquisaRelatorio = document.getElementById("pesquisa-relatorio");
const filtroData = document.getElementById("filtro-data-relatorio");

let timerMarca;
let timerRelatorio;

function verificarSupabase() {
    if (typeof supabaseClient === "undefined") {
        console.error("supabaseClient não encontrado. Confira config.js.");
        alert("Erro na conexão com Supabase. Confira config.js.");
        return false;
    }
    return true;
}

function mostrarAplicacao(usuario) {
    loginScreen.style.display = "none";
    app.style.display = "flex";

    const nome = usuario.user_metadata?.nome ||
        usuario.email?.split("@")[0] || "Usuário";

    document.querySelector(".sidebar-user strong").textContent = nome;
    document.querySelector(".user-avatar").textContent =
        nome.charAt(0).toUpperCase();

    carregarResumo();
}

function mostrarLogin() {
    loginScreen.style.display = "flex";
    app.style.display = "none";
}

loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!verificarSupabase()) return;

    const botao = document.getElementById("btn-entrar");

    try {
        botao.disabled = true;
        loginStatus.textContent = "Verificando acesso...";

        const { data, error } = await supabaseClient.auth.signInWithPassword({
            email: document.getElementById("email").value.trim(),
            password: document.getElementById("senha").value
        });

        if (error) throw error;

        mostrarAplicacao(data.user);
        loginStatus.textContent = "";

    } catch (erro) {
        loginStatus.textContent = erro.message;
    } finally {
        botao.disabled = false;
    }
});

document.getElementById("btn-cadastrar").addEventListener("click", async () => {
    if (!verificarSupabase()) return;

    const email = document.getElementById("email").value.trim();
    const senha = document.getElementById("senha").value;

    if (!email || !senha) {
        loginStatus.textContent = "Informe e-mail e senha.";
        return;
    }

    if (senha.length < 6) {
        loginStatus.textContent = "A senha precisa ter pelo menos 6 caracteres.";
        return;
    }

    try {
        const { data, error } = await supabaseClient.auth.signUp({
            email,
            password: senha
        });

        if (error) throw error;

        if (data.session) {
            mostrarAplicacao(data.user);
        } else {
            loginStatus.textContent =
                "Cadastro realizado! Confirme seu e-mail.";
        }

    } catch (erro) {
        loginStatus.textContent = erro.message;
    }
});

document.getElementById("btn-sair").addEventListener("click", async () => {
    const { error } = await supabaseClient.auth.signOut();

    if (error) {
        alert(error.message);
        return;
    }

    mostrarLogin();
});

async function verificarSessao() {
    if (!verificarSupabase()) return;

    try {
        const { data, error } = await supabaseClient.auth.getSession();
        if (error) throw error;

        if (data.session) {
            mostrarAplicacao(data.session.user);
        } else {
            mostrarLogin();
        }
    } catch (erro) {
        console.error(erro);
        mostrarLogin();
    }
}

verificarSessao();

// NAVEGAÇÃO

function navigate(pagina) {
    document.querySelectorAll(".page").forEach(p =>
        p.classList.remove("active")
    );

    const destino = document.getElementById(pagina);
    if (!destino) return;

    destino.classList.add("active");

    document.querySelectorAll(".nav-item").forEach(p =>
        p.classList.remove("active")
    );

    const indice = ["inicio", "estoque", "relatorios"].indexOf(pagina);

    if (indice >= 0) {
        document.querySelectorAll(".nav-item")[indice]
            .classList.add("active");
    }

    if (pagina === "relatorios") carregarRelatorios();
    if (pagina === "inicio") carregarResumo();
}

// MARCAS

campoPesquisa.addEventListener("input", () => {
    clearTimeout(timerMarca);
    timerMarca = setTimeout(pesquisarMarcas, 350);
});

async function pesquisarMarcas() {
    const termo = campoPesquisa.value.trim();
    listaProdutos.replaceChildren();

    if (!termo) {
        estoqueStatus.textContent = "Digite o nome de uma marca.";
        return;
    }

    estoqueStatus.textContent = "Pesquisando...";

    try {
        const { data: auth } = await supabaseClient.auth.getUser();
        if (!auth.user) throw new Error("Faça login novamente.");

        const { data, error } = await supabaseClient
            .from("marcas")
            .select("id,nome,foto_url")
            .eq("user_id", auth.user.id)
            .ilike("nome", `%${termo}%`)
            .order("nome");

        if (error) throw error;

        if (!data.length) {
            estoqueStatus.textContent = "Nenhuma marca encontrada.";
            return;
        }

        estoqueStatus.textContent = `${data.length} marca(s) encontrada(s).`;

        data.forEach(marca => {
            const card = document.createElement("div");
            card.className = "produto-card";

            const titulo = document.createElement("h3");
            titulo.textContent = marca.nome;
            card.appendChild(titulo);

            if (marca.foto_url) {
                const img = document.createElement("img");
                img.src = marca.foto_url;
                img.alt = marca.nome;
                img.loading = "lazy";
                card.appendChild(img);
            }

            listaProdutos.appendChild(card);
        });

    } catch (erro) {
        console.error(erro);
        estoqueStatus.textContent = "Erro: " + erro.message;
    }
}

// SELEÇÃO DE ARQUIVO

document.getElementById("selecionar-relatorio")
    .addEventListener("click", () => arquivoRelatorio.click());

arquivoRelatorio.addEventListener("change", () => {
    const arquivo = arquivoRelatorio.files[0];

    nomeArquivo.textContent = arquivo
        ? arquivo.name
        : "Nenhum arquivo selecionado";

    botaoSalvar.disabled = !arquivo;
});

// SALVAR RELATÓRIO

botaoSalvar.addEventListener("click", salvarRelatorio);


async function salvarRelatorio() {
    const fotos = Array.from(arquivoRelatorio.files);
    const nome = campoNome.value.trim();
    const data = campoData.value;

    if (!fotos.length || !nome || !data) {
        statusRelatorio.textContent =
            "Preencha o nome, a data e selecione a pasta de fotos.";
        return;
    }

    if (fotos.length > 50) {
        statusRelatorio.textContent =
            "O limite é de 50 fotografias por relatório.";
        return;
    }

    const tiposPermitidos = [
        "image/jpeg",
        "image/png",
        "image/webp"
    ];

    if (fotos.some(f => !tiposPermitidos.includes(f.type))) {
        statusRelatorio.textContent =
            "A pasta deve conter somente fotos JPG, PNG ou WEBP.";
        return;
    }

    if (fotos.some(f => f.size > 10 * 1024 * 1024)) {
        statusRelatorio.textContent =
            "Cada fotografia deve ter no máximo 10 MB.";
        return;
    }

    // Organiza as fotos pelo nome do arquivo
    fotos.sort((a, b) =>
        (a.webkitRelativePath || a.name)
            .localeCompare(
                b.webkitRelativePath || b.name,
                "pt-BR",
                { numeric: true }
            )
    );

    const caminhosEnviados = [];

    try {
        botaoSalvar.disabled = true;

        const { data: auth, error: authError } =
            await supabaseClient.auth.getUser();

        if (authError) throw authError;
        if (!auth.user) throw new Error("Faça login novamente.");

        const userId = auth.user.id;
        const pastaId = crypto.randomUUID();

        for (let i = 0; i < fotos.length; i++) {
            const foto = fotos[i];

            const extensao = foto.name
                .split(".")
                .pop()
                .toLowerCase();

            const caminho =
                `${userId}/${pastaId}/${String(i + 1).padStart(3, "0")}.${extensao}`;

            statusRelatorio.textContent =
                `Enviando foto ${i + 1} de ${fotos.length}...`;

            const { error } = await supabaseClient.storage
                .from("relatorios")
                .upload(caminho, foto);

            if (error) throw error;

            caminhosEnviados.push(caminho);
        }

        statusRelatorio.textContent =
            "Registrando relatório...";

        const { error: dbError } = await supabaseClient
            .from("relatorios")
            .insert({
                user_id: userId,
                nome,
                data_relatorio: data,
                arquivo_url: JSON.stringify(caminhosEnviados)
            });

        if (dbError) throw dbError;

        statusRelatorio.textContent =
            `${fotos.length} fotos salvas com sucesso!`;

        arquivoRelatorio.value = "";
        campoNome.value = "";
        campoData.value = "";

        document.getElementById("nome-relatorio").textContent =
            "Nenhuma pasta selecionada";

        await carregarRelatorios();
        await carregarResumo();

    } catch (erro) {
        console.error("Erro ao salvar relatório:", erro);

        if (caminhosEnviados.length) {
            const { error } = await supabaseClient.storage
                .from("relatorios")
                .remove(caminhosEnviados);

            if (error) {
                console.error("Erro ao remover fotos:", error);
            }
        }

        statusRelatorio.textContent =
            "Erro: " + erro.message;

    } finally {
        botaoSalvar.disabled = false;
    }
}


// PESQUISA DOS RELATÓRIOS

pesquisaRelatorio.addEventListener("input", () => {
    clearTimeout(timerRelatorio);
    timerRelatorio = setTimeout(carregarRelatorios, 300);
});

filtroData.addEventListener("change", carregarRelatorios);


async function excluirRelatorio(relatorio) {
    const confirmar = confirm(
        `Deseja realmente excluir o relatório "${relatorio.nome}" e todas as suas fotos?`
    );

    if (!confirmar) return;

    try {
        const { data: auth, error: authError } =
            await supabaseClient.auth.getUser();

        if (authError) throw authError;
        if (!auth.user) throw new Error("Faça login novamente.");

        // Recuperar caminhos das fotos
        let arquivos;

        try {
            arquivos = JSON.parse(relatorio.arquivo_url);
        } catch {
            arquivos = [relatorio.arquivo_url];
        }

        if (!Array.isArray(arquivos)) {
            arquivos = [arquivos];
        }

        // Excluir fotos do Storage
        const caminhos = arquivos.filter(Boolean);

        if (caminhos.length) {
            const { error: storageError } = await supabaseClient
                .storage
                .from("relatorios")
                .remove(caminhos);

            if (storageError) throw storageError;
        }

        // Excluir registro do banco
        const { error: dbError } = await supabaseClient
            .from("relatorios")
            .delete()
            .eq("id", relatorio.id)
            .eq("user_id", auth.user.id);

        if (dbError) throw dbError;

        alert("Relatório excluído com sucesso!");

        await carregarRelatorios();
        await carregarResumo();

    } catch (erro) {
        console.error("Erro ao excluir relatório:", erro);
        alert("Não foi possível excluir: " + erro.message);
    }
}

async function abrirRelatorio(relatorio) {
    try {
        let arquivos;

        try {
            arquivos = JSON.parse(relatorio.arquivo_url);
        } catch {
            arquivos = [relatorio.arquivo_url];
        }

        if (!Array.isArray(arquivos)) {
            arquivos = [arquivos];
        }

        arquivos = arquivos.filter(Boolean);

        if (!arquivos.length) {
            throw new Error("Nenhuma foto encontrada.");
        }

        let paginaAtual = 0;

        const visualizar = document.createElement("div");

        visualizar.style.cssText = `
            position: fixed;
            inset: 0;
            background: rgba(0,0,0,.95);
            z-index: 999999;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            padding: 15px;
        `;

        const titulo = document.createElement("h3");
        titulo.textContent = relatorio.nome;
        titulo.style.color = "white";

        const imagem = document.createElement("img");

        imagem.style.cssText = `
            max-width: 95%;
            max-height: 75vh;
            object-fit: contain;
        `;

        const contador = document.createElement("p");
        contador.style.color = "white";

        const controles = document.createElement("div");
        controles.style.cssText = `
            display: flex;
            gap: 10px;
            margin-top: 15px;
        `;

        const anterior = document.createElement("button");
        anterior.textContent = "Anterior";

        const proxima = document.createElement("button");
        proxima.textContent = "Próxima";

        const fechar = document.createElement("button");
        fechar.textContent = "Fechar";

        async function mostrarPagina() {
            contador.textContent = "Carregando...";

            const { data, error } = await supabaseClient.storage
                .from("relatorios")
                .createSignedUrl(arquivos[paginaAtual], 300);

            if (error) throw error;

            imagem.src = data.signedUrl;

            contador.textContent =
                `Página ${paginaAtual + 1} de ${arquivos.length}`;

            anterior.disabled = paginaAtual === 0;
            proxima.disabled = paginaAtual === arquivos.length - 1;
        }

        anterior.onclick = async () => {
            if (paginaAtual > 0) {
                paginaAtual--;
                await mostrarPagina();
            }
        };

        proxima.onclick = async () => {
            if (paginaAtual < arquivos.length - 1) {
                paginaAtual++;
                await mostrarPagina();
            }
        };

        fechar.onclick = () => visualizar.remove();

        controles.append(anterior, proxima, fechar);
        visualizar.append(titulo, imagem, contador, controles);

        document.body.appendChild(visualizar);

        await mostrarPagina();

    } catch (erro) {
        console.error("Erro ao abrir relatório:", erro);
        alert("Erro ao abrir relatório: " + erro.message);
    }
}


async function carregarRelatorios() {
    try {
        const { data: auth } = await supabaseClient.auth.getUser();

        if (!auth.user) {
            throw new Error("Faça login novamente.");
        }

        const termo = document.getElementById("pesquisa-relatorio").value.trim();
        const dataFiltro = document.getElementById("filtro-data-relatorio").value;

        let consulta = supabaseClient
            .from("relatorios")
            .select("id,nome,data_relatorio,arquivo_url")
            .eq("user_id", auth.user.id)
            .order("data_relatorio", { ascending: false });

        if (termo) {
            consulta = consulta.ilike("nome", `%${termo}%`);
        }

        if (dataFiltro) {
            consulta = consulta.eq("data_relatorio", dataFiltro);
        }

        const { data, error } = await consulta;

        if (error) throw error;

        listaRelatorios.replaceChildren();

        totalRelatorios.textContent = `${data.length} relatórios`;

        if (!data.length) {
            listaRelatorios.textContent =
                "Nenhum relatório encontrado.";
            return;
        }

        data.forEach(relatorio => {
            const card = document.createElement("div");
            card.className = "produto-card";

            const titulo = document.createElement("h3");
            titulo.textContent = relatorio.nome;

            const dataTexto = document.createElement("p");

            dataTexto.textContent = relatorio.data_relatorio
                ? new Date(relatorio.data_relatorio + "T12:00:00")
                    .toLocaleDateString("pt-BR")
                : "Data não informada";

            const abrir = document.createElement("button");
            abrir.textContent = "Visualizar relatório";

            abrir.addEventListener("click", async () => {
                try {
                    // Recupera todas as fotos
                    let arquivos;

                    try {
                        arquivos = JSON.parse(relatorio.arquivo_url);
                    } catch {
                        arquivos = [relatorio.arquivo_url];
                    }

                    if (!Array.isArray(arquivos)) {
                        arquivos = [arquivos];
                    }

                    arquivos = arquivos.filter(Boolean);

                    if (!arquivos.length) {
                        throw new Error("Nenhuma foto encontrada.");
                    }

                    let paginaAtual = 0;

                    const visualizar = document.createElement("div");

                    visualizar.style.cssText = `
                        position: fixed;
                        inset: 0;
                        background: rgba(0,0,0,0.95);
                        z-index: 99999;
                        display: flex;
                        flex-direction: column;
                        align-items: center;
                        justify-content: center;
                        padding: 15px;
                    `;

                    const tituloVisualizador =
                        document.createElement("h3");

                    tituloVisualizador.textContent = relatorio.nome;
                    tituloVisualizador.style.color = "white";

                    const imagem = document.createElement("img");

                    imagem.style.cssText = `
                        max-width: 95%;
                        max-height: 75vh;
                        object-fit: contain;
                    `;

                    const contador = document.createElement("p");
                    contador.style.color = "white";

                    const controles = document.createElement("div");

                    controles.style.cssText = `
                        display: flex;
                        gap: 10px;
                        flex-wrap: wrap;
                        justify-content: center;
                        margin-top: 15px;
                    `;

                    const anterior = document.createElement("button");
                    anterior.textContent = "Anterior";

                    const proxima = document.createElement("button");
                    proxima.textContent = "Próxima";

                    const fechar = document.createElement("button");
                    fechar.textContent = "Fechar";

                    async function mostrarPagina() {
                        contador.textContent = "Carregando página...";

                        anterior.disabled = true;
                        proxima.disabled = true;

                        const { data: link, error } =
                            await supabaseClient.storage
                                .from("relatorios")
                                .createSignedUrl(
                                    arquivos[paginaAtual],
                                    300
                                );

                        if (error) throw error;

                        imagem.src = link.signedUrl;

                        contador.textContent =
                            `Página ${paginaAtual + 1} de ${arquivos.length}`;

                        anterior.disabled = paginaAtual === 0;
                        proxima.disabled =
                            paginaAtual === arquivos.length - 1;
                    }

                    anterior.addEventListener("click", async () => {
                        if (paginaAtual > 0) {
                            paginaAtual--;

                            try {
                                await mostrarPagina();
                            } catch (erro) {
                                alert("Erro ao carregar página: " + erro.message);
                            }
                        }
                    });

                    proxima.addEventListener("click", async () => {
                        if (paginaAtual < arquivos.length - 1) {
                            paginaAtual++;

                            try {
                                await mostrarPagina();
                            } catch (erro) {
                                alert("Erro ao carregar página: " + erro.message);
                            }
                        }
                    });

                    fechar.addEventListener("click", () => {
                        visualizar.remove();
                    });

                    controles.append(
                        anterior,
                        proxima,
                        fechar
                    );

                    visualizar.append(
                        tituloVisualizador,
                        imagem,
                        contador,
                        controles
                    );

                    document.body.appendChild(visualizar);

                    await mostrarPagina();

                } catch (erro) {
                    console.error(erro);
                    alert("Erro ao abrir relatório: " + erro.message);
                }
            });

            // BOTÃO EXCLUIR
const excluir = document.createElement("button");

excluir.textContent = "Excluir relatório";
excluir.className = "secondary-button";

excluir.addEventListener("click", () => {
    excluirRelatorio(relatorio);
});

// ADICIONAR ELEMENTOS AO CARD
card.append(titulo, dataTexto, abrir, excluir);

listaRelatorios.appendChild(card);
        });
const excluir = document.createElement("button");

excluir.textContent = "Excluir relatório";
excluir.className = "secondary-button";

excluir.addEventListener("click", () => {
    excluirRelatorio(relatorio);
});
    } catch (erro) {
        console.error("Erro ao carregar relatórios:", erro);

        listaRelatorios.textContent =
            "Erro ao carregar relatórios: " + erro.message;
    }
}


async function pesquisarRelatorios() {
    const lista = document.getElementById("lista-produtos");
    const status = document.getElementById("estoque-status");
    const campo = document.getElementById("pesquisa-estoque");

    const termo = campo.value.trim();

    lista.replaceChildren();

    if (!termo) {
        status.textContent = "Digite o nome de um relatório.";
        return;
    }

    try {
        status.textContent = "Pesquisando...";

        const { data: auth } = await supabaseClient.auth.getUser();

        if (!auth.user) {
            throw new Error("Faça login novamente.");
        }

        const { data, error } = await supabaseClient
            .from("relatorios")
            .select("id,nome,data_relatorio,arquivo_url")
            .eq("user_id", auth.user.id)
            .ilike("nome", `%${termo}%`)
            .order("data_relatorio", { ascending: false });

        if (error) throw error;

        if (!data.length) {
            status.textContent = "Nenhum relatório encontrado.";
            return;
        }

        status.textContent = `${data.length} relatório(s) encontrado(s).`;

        data.forEach(relatorio => {
            const card = document.createElement("div");
            card.className = "produto-card";

            const titulo = document.createElement("h3");
            titulo.textContent = relatorio.nome;

            const dataTexto = document.createElement("p");
            dataTexto.textContent = relatorio.data_relatorio
                ? new Date(relatorio.data_relatorio + "T12:00:00")
                    .toLocaleDateString("pt-BR")
                : "Data não informada";

            const abrir = document.createElement("button");
            abrir.textContent = "Abrir relatório";
            abrir.addEventListener("click", () => {
                abrirRelatorio(relatorio);
            });

            card.append(titulo, dataTexto, abrir);
            lista.appendChild(card);
        });

    } catch (erro) {
        console.error(erro);
        status.textContent = "Erro na pesquisa: " + erro.message;
    }
}

document.getElementById("pesquisa-estoque")
    .addEventListener("input", pesquisarRelatorios);

// RESUMO

async function carregarResumo() {
    try {
        const { data: auth } = await supabaseClient.auth.getUser();
        if (!auth.user) return;

        const { count, error } = await supabaseClient
            .from("relatorios")
            .select("*", { count: "exact", head: true })
            .eq("user_id", auth.user.id);

        if (error) throw error;

        document.getElementById("resumo-relatorios").textContent = count ?? 0;

    } catch (erro) {
        console.error("Erro no resumo:", erro);
    }
}

console.log("Aplicação carregada!");
