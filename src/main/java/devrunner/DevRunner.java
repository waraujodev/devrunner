package devrunner;

import java.io.BufferedReader;
import java.io.Console;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.io.RandomAccessFile;
import java.nio.charset.Charset;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.InvalidPathException;
import java.nio.file.Path;
import java.text.Normalizer;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.Scanner;
import java.util.stream.Stream;

import sun.misc.Signal;
import sun.misc.SignalHandler;

/**
 * DevRunner: menu para cadastrar e executar projetos Java/Spring e Angular no Windows.
 * Distribuído como devrunner.jar + devrunner.bat (java -Dfile.encoding=UTF-8 -jar devrunner.jar).
 * Os dados (config, projetos.ini e logs) ficam em DEVRUNNER_HOME ou, por padrão, em %USERPROFILE%\.devrunner.
 */
public class DevRunner {

    /**
     * jdk e opts vazios = usam java.home e java.opts do config.properties (java).
     * installMaxsockets e servePort = valores sugeridos nos prompts; *Opts = parâmetros extras (angular).
     */
    record Projeto(String nome, String tipo, String caminho, String jdk, String opts,
            String installMaxsockets, String installOpts, String buildOpts, String servePort, String serveOpts) {
    }

    /** Onde e como um comando roda: nome usado na pasta de log, pasta de trabalho e JDK (vazio = sistema). */
    record Contexto(String projeto, Path dir, String jdk) {
    }

    /** Mensagem exibida na faixa de avisos da próxima tela, com a cor do tipo (info, sucesso, erro). */
    record Aviso(String cor, String texto) {
    }

    static final Path BASE = pastaDados();
    static final String VERSAO = versao();
    static final Path CONFIG = BASE.resolve("config").resolve("config.properties");
    static final Path PROJETOS = BASE.resolve("config").resolve("projetos.ini");
    static final Path LOGS = BASE.resolve("logs");
    static final Scanner IN = new Scanner(System.in, charsetConsole());
    static final int LARGURA = 80;
    /** Valores dos projetos angular quando a chave não existe no projetos.ini. */
    static final String PADRAO_MAXSOCKETS = "3";
    static final String PADRAO_PORTA = "4201";
    static final DateTimeFormatter FMT_ARQUIVO = DateTimeFormatter.ofPattern("yyyy-MM-dd_HH-mm-ss-SSS");
    static final DateTimeFormatter FMT_LOG = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm:ss");
    static final DateTimeFormatter FMT_DATA = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    /** Código de saída do Windows quando o processo é encerrado por Ctrl+C (STATUS_CONTROL_C_EXIT). */
    static final int CODIGO_CTRL_C = -1073741510;

    // Cores ANSI
    static final String RESET = "\u001b[0m";
    static final String TITULO = "\u001b[1;36m";
    static final String CIANO = "\u001b[36m";
    static final String AMARELO = "\u001b[33m";
    static final String VERDE = "\u001b[32m";
    static final String VERMELHO = "\u001b[31m";
    static final String CINZA = "\u001b[90m";

    static Map<String, String> config = new HashMap<>();
    static boolean cores = true;
    static final List<Aviso> avisos = new ArrayList<>();
    /** Título da janela: projeto aberto no submenu e comando em execução (null quando não há). */
    static String projetoAtual;
    static String comandoAtual;

    public static void main(String[] args) {
        carregarConfig();
        while (true) {
            cabecalho(null,
                    campo("Versão", VERSAO),
                    campo("Dados", BASE.toString()),
                    campo("Projetos", lerProjetos().size() + " cadastrado(s)"));
            opcao("1", "Listar projetos", "");
            opcao("2", "Cadastrar projeto", "");
            opcao("3", "Excluir projeto", "");
            opcao("4", "Limpar logs de todos os projetos", todosLogs().size() + " arquivo(s)");
            rodape(null);
            switch (lerOpcao()) {
                case 1 -> listar();
                case 2 -> cadastrar();
                case 3 -> excluir();
                case 4 -> limparTodosLogs();
                default -> avisarErro("Opção inválida.");
            }
        }
    }

    /** Pasta de dados: DEVRUNNER_HOME, se definida; senão %USERPROFILE%\.devrunner. */
    static Path pastaDados() {
        String home = System.getenv("DEVRUNNER_HOME");
        Path pasta = home != null && !home.isBlank() ? Path.of(home) : Path.of(System.getProperty("user.home"), ".devrunner");
        return pasta.toAbsolutePath().normalize();
    }

    /** Versão gravada no manifest do jar pelo Maven; "dev" quando roda direto do código-fonte. */
    static String versao() {
        String v = DevRunner.class.getPackage().getImplementationVersion();
        return v != null ? v : "dev";
    }

    // ---------- Tela ----------

    static Charset charsetConsole() {
        Console c = System.console();
        return c != null ? c.charset() : Charset.defaultCharset();
    }

    static String cor(String codigo, String texto) {
        return cores && !texto.isEmpty() ? codigo + texto + RESET : texto;
    }

    /** Tamanho visível do texto, sem os códigos de cor. */
    static int visivel(String s) {
        return s.replaceAll("\u001b\\[[0-9;]*m", "").length();
    }

    static String pad(String s, int largura) {
        return s + " ".repeat(Math.max(0, largura - visivel(s)));
    }

    /** Limpa a tela e troca o título da janela numa única chamada ao cmd. */
    static void limparTela(String tituloJanela) {
        String titulo = tituloJanela.replaceAll("[&|<>^\"%]", "");
        try {
            new ProcessBuilder("cmd", "/c", "cls & title " + titulo).inheritIO().start().waitFor();
        } catch (IOException e) {
            System.out.println();
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }

    static void separador() {
        System.out.println(cor(CINZA, "─".repeat(LARGURA)));
    }

    static void avisar(String msg) {
        avisos.add(new Aviso(AMARELO, msg));
    }

    static void avisarOk(String msg) {
        avisos.add(new Aviso(VERDE, msg));
    }

    static void avisarErro(String msg) {
        avisos.add(new Aviso(VERMELHO, msg));
    }

    /** Linha "Rótulo    : valor" do cabeçalho. */
    static String campo(String rotulo, String valor) {
        return cor(CINZA, String.format("%-10s:", rotulo)) + " " + valor;
    }

    /**
     * Limpa a tela, desenha a moldura com o título (null = menu principal), as linhas de informação
     * e os avisos pendentes. Também ajusta o título da janela.
     */
    static void cabecalho(String titulo, String... info) {
        limparTela(projetoAtual != null
                ? projetoAtual + (comandoAtual == null ? "" : " - " + comandoAtual)
                : titulo == null ? "DevRunner" : "DevRunner - " + titulo);
        String esquerda = "  DEVRUNNER" + (titulo == null ? "" : "  »  " + titulo);
        String direita = LocalDateTime.now().format(FMT_DATA) + "  ";
        int interno = LARGURA - 2;
        if (esquerda.length() + direita.length() > interno) {
            esquerda = esquerda.substring(0, Math.max(0, interno - direita.length() - 3)) + "...";
        }
        String meio = " ".repeat(interno - esquerda.length() - direita.length());
        System.out.println(cor(CIANO, "╔" + "═".repeat(interno) + "╗"));
        System.out.println(cor(CIANO, "║") + cor(TITULO, esquerda) + meio + cor(CINZA, direita) + cor(CIANO, "║"));
        System.out.println(cor(CIANO, "╚" + "═".repeat(interno) + "╝"));
        for (String i : info) {
            System.out.println("  " + i);
        }
        if (!avisos.isEmpty()) {
            separador();
            for (Aviso a : avisos) {
                System.out.println("  " + cor(a.cor(), "» " + a.texto()));
            }
            avisos.clear();
        }
        separador();
    }

    static void secao(String nome) {
        System.out.println();
        System.out.println("  " + cor(AMARELO, nome));
    }

    static void opcao(String tecla, String texto, String comando) {
        System.out.println("  " + cor(CIANO, "[" + tecla + "]") + " " + pad(texto, 32) + " " + cor(CINZA, comando));
    }

    /** Rodapé com o [X] Sair; textoZero = rótulo da opção 0 (null = sem opção 0). */
    static void rodape(String textoZero) {
        System.out.println();
        separador();
        String sair = cor(CIANO, "[X]") + " Sair";
        System.out.println(textoZero == null ? "  " + sair : "  " + cor(CIANO, "[0]") + " " + textoZero + "    " + sair);
    }

    // ---------- Config ----------

    static void carregarConfig() {
        config = new HashMap<>();
        if (!Files.exists(CONFIG)) {
            String modelo = """
                    # Configuração do DevRunner
                    # Pasta principal do Maven; o programa usa bin\\mvn.cmd dentro dela (nunca usa o mvn do PATH)
                    maven.cmd=
                    # Caminho completo do settings.xml
                    maven.settings=
                    # Opções da JVM para o java -jar (pode ficar vazio). Ex.: -Xmx256m. Cada projeto pode sobrescrever.
                    java.opts=
                    # Pasta do JDK padrão para projetos Java (a que contém bin\\java.exe).
                    # Vazio = usa o JAVA_HOME/PATH do sistema. Cada projeto pode sobrescrever.
                    java.home=
                    # Cores no menu (true/false). Use false se aparecerem códigos como ←[36m no console.
                    cores=true
                    """;
            try {
                Files.createDirectories(CONFIG.getParent());
                Files.writeString(CONFIG, modelo, StandardCharsets.UTF_8);
                avisar("config.properties não existia. Modelo criado em " + CONFIG);
                avisar("Preencha maven.cmd e maven.settings antes de usar as opções Maven.");
            } catch (IOException e) {
                avisarErro("Erro ao criar config.properties: " + e.getMessage());
            }
        } else {
            // Leitura manual: Properties.load trataria "\" dos caminhos Windows como escape.
            try {
                for (String linha : Files.readAllLines(CONFIG, StandardCharsets.UTF_8)) {
                    String l = linha.trim();
                    int eq = l.indexOf('=');
                    if (l.isEmpty() || l.startsWith("#") || eq < 0) {
                        continue;
                    }
                    config.put(l.substring(0, eq).trim(), l.substring(eq + 1).trim());
                }
            } catch (IOException e) {
                avisarErro("Erro ao ler config.properties: " + e.getMessage());
            }
        }
        cores = System.console() != null && !cfg("cores").equalsIgnoreCase("false");
    }

    static String cfg(String chave) {
        return config.getOrDefault(chave, "");
    }

    /** maven.cmd guarda a pasta principal do Maven; o executável fica em bin\mvn.cmd. */
    static String mvnCmd() {
        String pasta = cfg("maven.cmd");
        return pasta.isEmpty() ? "" : pasta + "\\bin\\mvn.cmd";
    }

    /** Path do texto, ou null se o caminho for inválido (ex.: contém < > |). */
    static Path caminho(String s) {
        try {
            return Path.of(s).toAbsolutePath().normalize();
        } catch (InvalidPathException e) {
            return null;
        }
    }

    static boolean arquivoExiste(String s) {
        Path p = caminho(s);
        return p != null && Files.isRegularFile(p);
    }

    static boolean pastaExiste(String s) {
        Path p = caminho(s);
        return p != null && Files.isDirectory(p);
    }

    static boolean mavenValido() {
        String pastaMaven = cfg("maven.cmd");
        String settings = cfg("maven.settings");
        boolean ok = true;
        if (pastaMaven.isEmpty()) {
            avisarErro("maven.cmd (pasta do Maven) não configurado em " + CONFIG);
            ok = false;
        } else if (caminho(pastaMaven) == null || !arquivoExiste(mvnCmd())) {
            avisarErro("mvn.cmd não encontrado em: " + pastaMaven + "\\bin");
            avisarErro("Confira se maven.cmd aponta para a pasta principal do Maven (a que contém bin).");
            ok = false;
        }
        if (settings.isEmpty()) {
            avisarErro("maven.settings não configurado em " + CONFIG);
            ok = false;
        } else if (!arquivoExiste(settings)) {
            avisarErro("maven.settings não encontrado: " + settings);
            ok = false;
        }
        return ok;
    }

    // ---------- Projetos ----------

    static List<Projeto> lerProjetos() {
        List<Projeto> lista = new ArrayList<>();
        if (!Files.exists(PROJETOS)) {
            return lista;
        }
        // Formato INI: [nome] abre um projeto; as linhas chave=valor seguintes pertencem a ele.
        try {
            String nome = null;
            Map<String, String> campos = new HashMap<>();
            for (String linha : Files.readAllLines(PROJETOS, StandardCharsets.UTF_8)) {
                String l = linha.trim();
                if (l.isEmpty() || l.startsWith("#")) {
                    continue;
                }
                if (l.startsWith("[") && l.endsWith("]")) {
                    adicionarProjeto(lista, nome, campos);
                    nome = l.substring(1, l.length() - 1).trim();
                    campos = new HashMap<>();
                } else if (l.contains("=") && nome != null) {
                    int eq = l.indexOf('=');
                    campos.put(l.substring(0, eq).trim(), l.substring(eq + 1).trim());
                }
            }
            adicionarProjeto(lista, nome, campos);
        } catch (IOException e) {
            avisarErro("Erro ao ler projetos.ini: " + e.getMessage());
        }
        return lista;
    }

    static void adicionarProjeto(List<Projeto> lista, String nome, Map<String, String> campos) {
        if (nome == null) {
            return;
        }
        String tipo = campos.getOrDefault("tipo", "");
        String caminho = campos.getOrDefault("caminho", "");
        if (tipo.isEmpty() || caminho.isEmpty()) {
            avisarErro("Projeto [" + nome + "] ignorado em projetos.ini: falta tipo ou caminho.");
            return;
        }
        if (!tipo.equals("java") && !tipo.equals("angular")) {
            avisarErro("Projeto [" + nome + "] ignorado em projetos.ini: tipo '" + tipo + "' inválido (use java ou angular).");
            return;
        }
        lista.add(new Projeto(nome, tipo, caminho,
                campos.getOrDefault("jdk", ""), campos.getOrDefault("java.opts", ""),
                // Chave ausente = padrão; chave presente e vazia = sem o parâmetro.
                campos.getOrDefault("install.maxsockets", PADRAO_MAXSOCKETS), campos.getOrDefault("install.opts", ""),
                campos.getOrDefault("build.opts", ""),
                campos.getOrDefault("serve.port", PADRAO_PORTA), campos.getOrDefault("serve.opts", "")));
    }

    static void salvarProjetos(List<Projeto> lista) {
        List<String> linhas = new ArrayList<>();
        linhas.add("# Projetos cadastrados no DevRunner. Uma seção por projeto.");
        linhas.add("# Java: jdk e java.opts são opcionais. Angular: as chaves install.*, build.* e serve.* podem ser editadas à mão.");
        for (Projeto p : lista) {
            linhas.add("");
            linhas.add("[" + p.nome() + "]");
            linhas.add("tipo=" + p.tipo());
            linhas.add("caminho=" + p.caminho());
            if (!p.jdk().isEmpty()) {
                linhas.add("jdk=" + p.jdk());
            }
            if (!p.opts().isEmpty()) {
                linhas.add("java.opts=" + p.opts());
            }
            if (p.tipo().equals("angular")) {
                linhas.add("# maxsockets sugerido no npm install (vazio = sem --maxsockets)");
                linhas.add("install.maxsockets=" + p.installMaxsockets());
                linhas.add("# Parâmetros extras do npm install. Ex.: --legacy-peer-deps");
                linhas.add("install.opts=" + p.installOpts());
                linhas.add("# Parâmetros extras do build. Ex.: -- --configuration=production");
                linhas.add("build.opts=" + p.buildOpts());
                linhas.add("# Porta sugerida no serve (vazio = sem -l)");
                linhas.add("serve.port=" + p.servePort());
                linhas.add("# Parâmetros extras do serve. Ex.: --no-clipboard");
                linhas.add("serve.opts=" + p.serveOpts());
            }
        }
        try {
            Files.write(PROJETOS, linhas, StandardCharsets.UTF_8);
        } catch (IOException e) {
            avisarErro("Erro ao gravar projetos.ini: " + e.getMessage());
        }
    }

    static void cadastrar() {
        cabecalho("Cadastrar projeto");
        System.out.println();
        System.out.print("  Caminho da pasta: ");
        String entrada = lerLinha().trim().replace("\"", "");
        if (entrada.isEmpty()) {
            avisar("Caminho vazio. Cadastro cancelado.");
            return;
        }
        Path pasta = caminho(entrada);
        if (pasta == null) {
            avisarErro("Caminho inválido: " + entrada);
            return;
        }
        if (!Files.isDirectory(pasta)) {
            avisarErro("Pasta não existe: " + pasta);
            return;
        }
        List<Projeto> lista = lerProjetos();
        String caminho = pasta.toString();
        if (lista.stream().anyMatch(p -> p.caminho().equalsIgnoreCase(caminho))) {
            avisarErro("Esse caminho já está cadastrado: " + caminho);
            return;
        }

        boolean temPom = Files.exists(pasta.resolve("pom.xml"));
        boolean temPackage = Files.exists(pasta.resolve("package.json"));
        String tipo;
        if (temPom && temPackage) {
            System.out.println();
            System.out.println("  A pasta tem pom.xml e package.json. Qual o tipo?");
            opcao("1", "java", "");
            opcao("2", "angular", "");
            rodape("Cancelar");
            int op = lerOpcao();
            if (op == 1) {
                tipo = "java";
            } else if (op == 2) {
                tipo = "angular";
            } else {
                avisar("Cadastro cancelado.");
                return;
            }
        } else if (temPom) {
            tipo = "java";
        } else if (temPackage) {
            tipo = "angular";
        } else {
            avisarErro("Pasta sem pom.xml nem package.json. Cadastro recusado.");
            return;
        }

        String sugestao = pasta.getFileName() != null ? pasta.getFileName().toString() : caminho;
        System.out.print("  Nome " + cor(CINZA, "[" + sugestao + "]") + ": ");
        String nome = lerLinha().trim();
        if (nome.isEmpty()) {
            nome = sugestao;
        }
        String erro = validarNome(nome, lista, null);
        if (erro != null) {
            avisarErro(erro + " Cadastro cancelado.");
            return;
        }
        lista.add(new Projeto(nome, tipo, caminho, "", "", PADRAO_MAXSOCKETS, "", "", PADRAO_PORTA, ""));
        salvarProjetos(lista);
        avisarOk("Projeto cadastrado: " + nome + " (" + tipo + ")");
    }

    /**
     * Regras de nome de projeto. ignorar = projeto em edição (não conta como duplicado de si mesmo).
     * Retorna a mensagem de erro ou null se o nome for válido.
     */
    static String validarNome(String nome, List<Projeto> lista, Projeto ignorar) {
        if (nome.isEmpty()) {
            return "O nome não pode ser vazio.";
        }
        if (nome.matches(".*[\\[\\]=].*")) {
            return "O nome não pode conter '[', ']' ou '='.";
        }
        for (Projeto p : lista) {
            if (ignorar != null && p.nome().equalsIgnoreCase(ignorar.nome())) {
                continue;
            }
            if (p.nome().equalsIgnoreCase(nome)) {
                return "Já existe um projeto com o nome " + nome + ".";
            }
            if (seguro(p.nome()).equalsIgnoreCase(seguro(nome))) {
                return "O nome " + nome + " usaria a mesma pasta de logs do projeto " + p.nome() + ".";
            }
        }
        return null;
    }

    /** Tabela numerada de projetos com o status da última execução. */
    static void tabelaProjetos(List<Projeto> lista) {
        List<String> status = lista.stream().map(p -> ultimaExecucao(p.nome())).toList();
        int larguraNome = Math.max(4, lista.stream().mapToInt(p -> p.nome().length()).max().orElse(4));
        int larguraStatus = Math.max(15, status.stream().mapToInt(DevRunner::visivel).max().orElse(15));
        System.out.println();
        System.out.println("  " + cor(CINZA, pad("#", 5) + pad("Nome", larguraNome + 2) + pad("Tipo", 9)
                + pad("Última execução", larguraStatus + 2) + "Caminho"));
        for (int i = 0; i < lista.size(); i++) {
            Projeto p = lista.get(i);
            System.out.println("  " + pad(cor(CIANO, "[" + (i + 1) + "]"), 5) + pad(p.nome(), larguraNome + 2)
                    + pad(p.tipo(), 9) + pad(status.get(i), larguraStatus + 2) + cor(CINZA, p.caminho()));
        }
    }

    static void listar() {
        while (true) {
            List<Projeto> lista = lerProjetos();
            if (lista.isEmpty()) {
                avisar("Nenhum projeto cadastrado.");
                return;
            }
            cabecalho("Projetos");
            tabelaProjetos(lista);
            rodape("Voltar");
            int op = lerOpcao();
            if (op == 0) {
                return;
            }
            if (op < 1 || op > lista.size()) {
                avisarErro("Opção inválida.");
                continue;
            }
            Projeto p = lista.get(op - 1);
            if (!pastaExiste(p.caminho())) {
                avisarErro("Pasta do projeto não existe mais ou é inválida: " + p.caminho());
                continue;
            }
            if (p.tipo().equals("java")) {
                submenuJava(p);
            } else {
                submenuAngular(p);
            }
            projetoAtual = null;
        }
    }

    static void excluir() {
        while (true) {
            List<Projeto> lista = lerProjetos();
            if (lista.isEmpty()) {
                avisar("Nenhum projeto cadastrado.");
                return;
            }
            cabecalho("Excluir projeto", "Remove apenas o cadastro. A pasta do projeto NÃO é apagada.");
            tabelaProjetos(lista);
            rodape("Voltar");
            int op = lerOpcao();
            if (op == 0) {
                return;
            }
            if (op < 1 || op > lista.size()) {
                avisarErro("Opção inválida.");
                continue;
            }
            Projeto p = lista.get(op - 1);
            System.out.print("  Excluir " + p.nome() + " do cadastro? (S/N): ");
            if (!lerLinha().trim().equalsIgnoreCase("S")) {
                avisar("Exclusão cancelada.");
                return;
            }
            lista.remove(op - 1);
            salvarProjetos(lista);
            avisarOk("Projeto removido do cadastro: " + p.nome());
            int logs = qtdLogs(p.nome());
            if (logs > 0) {
                System.out.print("  Apagar também os " + logs + " log(s) do projeto? (S/N): ");
                if (lerLinha().trim().equalsIgnoreCase("S")) {
                    apagarLogs(p.nome());
                } else {
                    avisar("Logs mantidos em " + pastaLogs(p.nome()));
                }
            }
            return;
        }
    }

    // ---------- Submenu Java ----------

    static void submenuJava(Projeto p) {
        String[][] maven = {
                {"Run Maven Spring", "spring-boot:run"},
                {"Clean package pulando testes", "clean package -DskipTests"},
                {"Clean package", "clean package"},
                {"Clean install pulando testes", "clean install -DskipTests"},
                {"Clean install", "clean install"}
        };
        while (true) {
            carregarConfig();
            Path dir = Path.of(p.caminho());
            String jdk = p.jdk().isEmpty() ? cfg("java.home") : p.jdk();
            String origemJdk = !p.jdk().isEmpty() ? "do projeto"
                    : jdk.isEmpty() ? "JAVA_HOME/PATH do sistema" : "padrão do config";
            String opts = p.opts().isEmpty() ? cfg("java.opts") : p.opts();
            String origemOpts = !p.opts().isEmpty() ? "do projeto" : "padrão do config";
            String java = "java " + (opts.isEmpty() ? "" : opts + " ") + "-jar ";
            Contexto ctx = new Contexto(p.nome(), dir, jdk);
            projetoAtual = p.nome();

            cabecalho(p.nome() + " (java)",
                    campo("Pasta", p.caminho()),
                    campo("mvn", mvnCmd()),
                    campo("settings", cfg("maven.settings")),
                    campo("JDK", (jdk.isEmpty() ? "" : jdk + " ") + cor(CINZA, "(" + origemJdk + ")")),
                    campo("java.opts", opts.isEmpty() ? cor(CINZA, "(nenhuma)") : opts + " " + cor(CINZA, "(" + origemOpts + ")")),
                    campo("Última", ultimaExecucao(p.nome())));
            secao("EXECUTAR");
            opcao("1", "Run", java + "target\\<jar>");
            opcao("2", maven[0][0], "mvn -s settings.xml " + maven[0][1]);
            secao("BUILD");
            for (int i = 1; i < maven.length; i++) {
                opcao(String.valueOf(i + 2), maven[i][0], "mvn -s settings.xml " + maven[i][1]);
            }
            secao("CONFIGURAÇÃO");
            opcao("7", "Editar projeto", "nome, pasta, JDK, java.opts");
            opcao("8", "Limpar logs do projeto", qtdLogs(p.nome()) + " arquivo(s)");
            rodape("Voltar");

            int op = lerOpcao();
            if (op == 0) {
                return;
            } else if (op == 1) {
                String jar = escolherJar(dir);
                if (jar != null && jdkValido(jdk)) {
                    executar(ctx, "Run", java + q("target\\" + jar), true);
                }
            } else if (op >= 2 && op <= 6) {
                if (mavenValido() && jdkValido(jdk)) {
                    String[] m = maven[op - 2];
                    executar(ctx, m[0], q(mvnCmd()) + " -s " + q(cfg("maven.settings")) + " " + m[1], true);
                }
            } else if (op == 7) {
                p = editarProjeto(p);
            } else if (op == 8) {
                limparLogs(p.nome());
            } else {
                avisarErro("Opção inválida.");
            }
        }
    }

    static boolean jdkValido(String jdk) {
        if (jdk.isEmpty() || arquivoExiste(jdk + "\\bin\\java.exe")) {
            return true;
        }
        avisarErro("JDK inválido (bin\\java.exe não encontrado): " + jdk);
        avisarErro("Ajuste o java.home no config.properties ou use a opção 7 (Editar projeto).");
        return false;
    }

    // ---------- Edição de projeto ----------

    /**
     * Edita nome e pasta (e, em projetos Java, JDK e java.opts). Enter mantém o valor; "-" volta ao
     * padrão do config. Tudo ou nada: se algo for inválido, nada é gravado. Retorna o projeto atualizado.
     */
    static Projeto editarProjeto(Projeto p) {
        boolean java = p.tipo().equals("java");
        List<String> info = new ArrayList<>();
        info.add(campo("Nome", p.nome()));
        info.add(campo("Pasta", p.caminho()));
        if (java) {
            info.add(campo("JDK", p.jdk().isEmpty() ? cor(CINZA, "(padrão do config)") : p.jdk()));
            info.add(campo("java.opts", p.opts().isEmpty() ? cor(CINZA, "(padrão do config)") : p.opts()));
        }
        info.add(cor(CINZA, "Enter mantém o valor atual." + (java ? " '-' volta ao padrão do config (JDK e java.opts)." : "")));
        cabecalho(p.nome() + " - Editar projeto", info.toArray(String[]::new));
        System.out.println();

        String nome = perguntar("Nome", p.nome());
        String pastaTxt = perguntar("Pasta", p.caminho()).replace("\"", "");
        String jdk = p.jdk();
        String opts = p.opts();
        if (java) {
            jdk = perguntarComPadrao("JDK", p.jdk()).replace("\"", "");
            opts = perguntarComPadrao("java.opts", p.opts());
        }

        List<Projeto> lista = lerProjetos();
        String erro = validarNome(nome, lista, p);
        Path pasta = caminho(pastaTxt);
        String marcador = java ? "pom.xml" : "package.json";
        if (erro == null && (pasta == null || !Files.isDirectory(pasta))) {
            erro = "Pasta não existe ou é inválida: " + pastaTxt;
        } else if (erro == null && lista.stream().anyMatch(x -> !x.nome().equalsIgnoreCase(p.nome())
                && x.caminho().equalsIgnoreCase(pasta.toString()))) {
            erro = "Essa pasta já está cadastrada em outro projeto: " + pasta;
        } else if (erro == null && !Files.exists(pasta.resolve(marcador))) {
            erro = "A pasta não tem " + marcador + " (projeto " + p.tipo() + "): " + pasta;
        }
        if (erro == null && !jdk.isEmpty()) {
            Path pastaJdk = caminho(jdk);
            if (pastaJdk == null || !Files.isRegularFile(pastaJdk.resolve("bin").resolve("java.exe"))) {
                erro = "bin\\java.exe não encontrado no JDK: " + jdk;
            } else {
                jdk = pastaJdk.toString();
            }
        }
        if (erro != null) {
            avisarErro(erro);
            avisar("Nada foi alterado.");
            return p;
        }

        Projeto novo = new Projeto(nome, p.tipo(), pasta.toString(), jdk, opts,
                p.installMaxsockets(), p.installOpts(), p.buildOpts(), p.servePort(), p.serveOpts());
        lista.replaceAll(x -> x.nome().equalsIgnoreCase(p.nome()) ? novo : x);
        salvarProjetos(lista);
        if (!seguro(nome).equalsIgnoreCase(seguro(p.nome()))) {
            moverLogs(p.nome(), nome);
        }
        avisarOk("Projeto atualizado: " + nome);
        return novo;
    }

    /** Pergunta um valor mostrando o atual; Enter mantém o atual. */
    static String perguntar(String rotulo, String atual) {
        System.out.print("  " + String.format("%-10s", rotulo) + cor(CINZA, "[" + atual + "]") + ": ");
        String entrada = lerLinha().trim();
        return entrada.isEmpty() ? atual : entrada;
    }

    /** Como perguntar(), mas "-" devolve vazio (usar o padrão do config). */
    static String perguntarComPadrao(String rotulo, String atual) {
        String exibido = atual.isEmpty() ? "padrão do config" : atual;
        System.out.print("  " + String.format("%-10s", rotulo) + cor(CINZA, "[" + exibido + "]") + ": ");
        String entrada = lerLinha().trim();
        if (entrada.isEmpty()) {
            return atual;
        }
        return entrada.equals("-") ? "" : entrada;
    }

    static void moverLogs(String antigo, String novo) {
        Path origem = pastaLogs(antigo);
        if (!Files.isDirectory(origem)) {
            return;
        }
        try {
            Files.move(origem, pastaLogs(novo));
        } catch (IOException e) {
            avisar("Não foi possível mover os logs (em uso ou destino já existe). Eles continuam em " + origem);
        }
    }

    static String escolherJar(Path dir) {
        Path target = dir.resolve("target");
        List<String> jars = new ArrayList<>();
        if (Files.isDirectory(target)) {
            try (Stream<Path> s = Files.list(target)) {
                s.filter(f -> Files.isRegularFile(f) && f.getFileName().toString().toLowerCase().endsWith(".jar"))
                        .map(f -> f.getFileName().toString())
                        .sorted()
                        .forEach(jars::add);
            } catch (IOException e) {
                avisarErro("Erro ao listar target: " + e.getMessage());
                return null;
            }
        }
        return escolher(jars, "Nenhum .jar em target\\. Rode um clean package antes.", "Escolha o jar");
    }

    // ---------- Submenu Angular ----------

    static void submenuAngular(Projeto p) {
        while (true) {
            Contexto ctx = new Contexto(p.nome(), Path.of(p.caminho()), "");
            projetoAtual = p.nome();
            String build = comando("npm run build", p.buildOpts());
            String serve = comandoServe("dist\\<pasta>", p.servePort(), p.serveOpts());
            cabecalho(p.nome() + " (angular)",
                    campo("Pasta", p.caminho()),
                    campo("Última", ultimaExecucao(p.nome())),
                    cor(CINZA, "maxsockets, porta e *.opts vêm do projetos.ini; maxsockets e porta são perguntados."));
            secao("BUILD");
            opcao("1", "Install", comandoInstall(p.installMaxsockets(), p.installOpts()));
            opcao("2", "Build", build);
            secao("EXECUTAR");
            opcao("3", "Serve", serve);
            opcao("4", "Build + Serve", build + " && " + serve);
            secao("MANUTENÇÃO");
            opcao("5", "Editar projeto", "nome, pasta");
            opcao("6", "Limpar logs do projeto", qtdLogs(p.nome()) + " arquivo(s)");
            opcao("7", "Instalar serve global", "npm install -g serve");
            rodape("Voltar");

            switch (lerOpcao()) {
                case 0 -> {
                    return;
                }
                case 1 -> install(ctx, p);
                case 2 -> executar(ctx, "Build", build, true);
                case 3 -> {
                    String porta = serveInstalado() ? perguntarPorta(p) : null;
                    if (porta != null) {
                        serve(ctx, porta, p.serveOpts());
                    }
                }
                case 4 -> {
                    // Porta antes do build; sem pausa no sucesso do build: segue direto para o serve.
                    String porta = serveInstalado() ? perguntarPorta(p) : null;
                    if (porta == null) {
                        continue;
                    }
                    if (executar(ctx, "Build", build, false) == 0) {
                        serve(ctx, porta, p.serveOpts());
                    } else {
                        avisar("Serve não executado.");
                    }
                }
                case 5 -> p = editarProjeto(p);
                case 6 -> limparLogs(p.nome());
                case 7 -> executar(ctx, "Instalar serve", "npm install -g serve", true);
                default -> avisarErro("Opção inválida.");
            }
        }
    }

    /** Junta o comando base com as partes não vazias, separadas por espaço. */
    static String comando(String base, String... partes) {
        StringBuilder sb = new StringBuilder(base);
        for (String parte : partes) {
            if (!parte.isEmpty()) {
                sb.append(' ').append(parte);
            }
        }
        return sb.toString();
    }

    static String comandoInstall(String maxsockets, String opts) {
        return comando("npm install", maxsockets.isEmpty() ? "" : "--maxsockets " + maxsockets, opts);
    }

    static String comandoServe(String pasta, String porta, String opts) {
        return comando("serve -s " + pasta, porta.isEmpty() ? "" : "-l " + porta, opts);
    }

    /**
     * Pergunta um valor numérico sugerindo o do projetos.ini: Enter usa a sugestão, "-" = sem o parâmetro.
     * O valor digitado vale só para esta execução. Retorna "" (sem), o número, ou null se for inválido.
     */
    static String perguntarNumero(String rotulo, String sugestao, int maximo) {
        System.out.println();
        System.out.print("  " + rotulo + " " + cor(CINZA, "[" + (sugestao.isEmpty() ? "nenhum" : sugestao) + "]")
                + cor(CINZA, " ('-' = sem)") + ": ");
        String entrada = lerLinha().trim();
        String valor = entrada.isEmpty() ? sugestao : entrada.equals("-") ? "" : entrada;
        if (valor.isEmpty() || (valor.matches("[1-9]\\d{0,4}") && Integer.parseInt(valor) <= maximo)) {
            return valor;
        }
        avisarErro(rotulo + " inválido: " + valor + " (use um número entre 1 e " + maximo + ").");
        return null;
    }

    static void install(Contexto ctx, Projeto p) {
        String maxsockets = perguntarNumero("maxsockets", p.installMaxsockets(), 1000);
        if (maxsockets != null) {
            executar(ctx, "Install", comandoInstall(maxsockets, p.installOpts()), true);
        }
    }

    static String perguntarPorta(Projeto p) {
        return perguntarNumero("Porta", p.servePort(), 65535);
    }

    static void serve(Contexto ctx, String porta, String opts) {
        String pasta = escolherDist(ctx.dir());
        if (pasta != null) {
            executar(ctx, "Serve", comandoServe(q(pasta), porta, opts), true);
        }
    }

    static boolean serveInstalado() {
        try {
            Process proc = new ProcessBuilder("cmd", "/c", "where serve")
                    .redirectOutput(ProcessBuilder.Redirect.DISCARD)
                    .redirectError(ProcessBuilder.Redirect.DISCARD)
                    .start();
            if (proc.waitFor() == 0) {
                return true;
            }
        } catch (IOException e) {
            // trata como não instalado
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
        avisarErro("O serve não está instalado. Use a opção 7 deste menu (npm install -g serve).");
        return false;
    }

    static String escolherDist(Path dir) {
        Path dist = dir.resolve("dist");
        List<String> pastas = new ArrayList<>();
        if (Files.isDirectory(dist)) {
            try (Stream<Path> s = Files.walk(dist)) {
                s.filter(d -> Files.isDirectory(d) && Files.isRegularFile(d.resolve("index.html")))
                        .map(d -> dir.relativize(d).toString())
                        .sorted()
                        .forEach(pastas::add);
            } catch (IOException e) {
                avisarErro("Erro ao listar dist: " + e.getMessage());
                return null;
            }
        }
        return escolher(pastas, "Nenhuma pasta com index.html em dist\\. Rode o build antes.", "Escolha a pasta para o serve");
    }

    // ---------- Execução ----------

    /**
     * Executa via cmd na mesma janela. A saída (stdout + stderr) vai para a tela e para um log próprio
     * desta execução em logs\<projeto>\, então várias janelas do menu nunca escrevem no mesmo arquivo.
     * O menu ignora Ctrl+C enquanto o filho roda. Se ctx.jdk não for vazio, o filho recebe
     * JAVA_HOME = jdk e jdk\bin no início do PATH. pausarSeSucesso = false só pausa quando falha.
     */
    static int executar(Contexto ctx, String acao, String comando, boolean pausarSeSucesso) {
        LocalDateTime inicio = LocalDateTime.now();
        Path log = pastaLogs(ctx.projeto())
                .resolve(inicio.format(FMT_ARQUIVO) + "_" + seguro(acao).toLowerCase() + ".log");
        String jdkTexto = ctx.jdk().isEmpty() ? "(sistema)" : ctx.jdk();

        comandoAtual = acao;
        cabecalho(ctx.projeto() + " - " + acao,
                campo("Comando", comando),
                campo("Pasta", ctx.dir().toString()),
                campo("JDK", jdkTexto),
                campo("Log", log.toString()),
                cor(CINZA, "Ctrl+C encerra o comando e volta ao menu."));
        comandoAtual = null;
        System.out.println();

        SignalHandler anterior = Signal.handle(new Signal("INT"), sig -> {
        });
        int codigo = -1;
        try {
            Files.createDirectories(log.getParent());
            try (OutputStream arq = Files.newOutputStream(log)) {
                // Rótulos do log em ASCII: ultimaExecucao() depende deles.
                escreverLog(arq, "Projeto : " + ctx.projeto(),
                        "Acao    : " + acao,
                        "Comando : " + comando,
                        "Pasta   : " + ctx.dir(),
                        "JDK     : " + jdkTexto,
                        "Inicio  : " + inicio.format(FMT_LOG),
                        "-".repeat(LARGURA));

                // /s + aspas externas: o cmd remove só o primeiro e o último ", preservando caminhos entre aspas.
                ProcessBuilder pb = new ProcessBuilder("cmd", "/s", "/c", "\"" + comando + "\"")
                        .directory(ctx.dir().toFile())
                        .redirectInput(ProcessBuilder.Redirect.INHERIT)
                        .redirectErrorStream(true);
                if (!ctx.jdk().isEmpty()) {
                    Map<String, String> env = pb.environment();
                    env.put("JAVA_HOME", ctx.jdk());
                    env.put("PATH", Path.of(ctx.jdk(), "bin") + ";" + env.getOrDefault("PATH", ""));
                }
                Process proc = pb.start();
                // Copia os bytes sem conversão para a tela e para o log.
                try (InputStream saida = proc.getInputStream()) {
                    byte[] buf = new byte[8192];
                    int n;
                    while ((n = saida.read(buf)) != -1) {
                        System.out.write(buf, 0, n);
                        System.out.flush();
                        arq.write(buf, 0, n);
                    }
                }
                codigo = proc.waitFor();

                escreverLog(arq, "-".repeat(LARGURA),
                        "Fim     : " + LocalDateTime.now().format(FMT_LOG),
                        "Duracao : " + duracao(inicio),
                        "Codigo  : " + codigo);
            }
        } catch (IOException e) {
            avisarErro("Erro ao executar: " + e.getMessage());
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        } finally {
            Signal.handle(new Signal("INT"), anterior);
        }

        String situacao = codigo == 0 ? "concluído com sucesso"
                : codigo == CODIGO_CTRL_C || codigo == 130 ? "interrompido (Ctrl+C)" : "terminou com erro";
        String resumo = acao + " " + situacao + " (código " + codigo + ") em " + duracao(inicio);
        String corResumo = codigo == 0 ? VERDE : codigo == CODIGO_CTRL_C || codigo == 130 ? AMARELO : VERMELHO;
        if (codigo != 0 || pausarSeSucesso) {
            System.out.println();
            separador();
            System.out.println("  " + cor(corResumo, "» " + resumo));
            System.out.println("  " + cor(CINZA, "Log: " + log));
            separador();
            System.out.print("  Pressione Enter para continuar...");
            lerLinha();
        }
        avisos.add(new Aviso(corResumo, resumo));
        avisos.add(new Aviso(CINZA, "Log: " + log));
        return codigo;
    }

    static void escreverLog(OutputStream arq, String... linhas) throws IOException {
        for (String l : linhas) {
            arq.write((l + "\r\n").getBytes(StandardCharsets.UTF_8));
        }
    }

    static String duracao(LocalDateTime inicio) {
        long s = Duration.between(inicio, LocalDateTime.now()).getSeconds();
        return String.format("%02d:%02d:%02d", s / 3600, (s % 3600) / 60, s % 60);
    }

    /** Remove acentos e troca caracteres inválidos em nome de arquivo/pasta do Windows (e espaços) por "-". */
    static String seguro(String s) {
        String semAcento = Normalizer.normalize(s.trim(), Normalizer.Form.NFD).replaceAll("\\p{M}", "");
        return semAcento.replaceAll("[\\\\/:*?\"<>|\\s]+", "-");
    }

    // ---------- Logs ----------

    static Path pastaLogs(String projeto) {
        return LOGS.resolve(seguro(projeto));
    }

    static List<Path> arquivosLog(String projeto) {
        return arquivosLog(pastaLogs(projeto));
    }

    static List<Path> arquivosLog(Path pasta) {
        if (!Files.isDirectory(pasta)) {
            return List.of();
        }
        try (Stream<Path> s = Files.list(pasta)) {
            return s.filter(f -> Files.isRegularFile(f) && f.getFileName().toString().endsWith(".log"))
                    .sorted()
                    .toList();
        } catch (IOException e) {
            return List.of();
        }
    }

    static int qtdLogs(String projeto) {
        return arquivosLog(projeto).size();
    }

    /**
     * Resumo colorido do log mais recente do projeto: ação, situação e há quanto tempo.
     * Lê só o começo (Acao) e os últimos 2 KB (Codigo), para não carregar logs grandes.
     */
    static String ultimaExecucao(String projeto) {
        List<Path> logs = arquivosLog(projeto);
        if (logs.isEmpty()) {
            return cor(CINZA, "sem execuções");
        }
        Path log = logs.get(logs.size() - 1);
        try {
            String acao = "?";
            try (BufferedReader r = new BufferedReader(
                    new InputStreamReader(Files.newInputStream(log), StandardCharsets.UTF_8))) {
                for (int i = 0; i < 10; i++) {
                    String l = r.readLine();
                    if (l == null) {
                        break;
                    }
                    if (l.startsWith("Acao    : ")) {
                        acao = l.substring(10).trim();
                        break;
                    }
                }
            }
            String fim;
            try (RandomAccessFile raf = new RandomAccessFile(log.toFile(), "r")) {
                long tamanho = raf.length();
                int ler = (int) Math.min(2048, tamanho);
                byte[] buf = new byte[ler];
                raf.seek(tamanho - ler);
                raf.readFully(buf);
                fim = new String(buf, StandardCharsets.UTF_8);
            }
            int pos = fim.lastIndexOf("Codigo  : ");
            String situacao;
            if (pos < 0) {
                situacao = cor(AMARELO, "EM EXECUÇÃO OU ABORTADO");
            } else {
                int codigo = Integer.parseInt(fim.substring(pos + 10).trim().split("\\s+")[0]);
                situacao = codigo == 0 ? cor(VERDE, "OK")
                        : codigo == CODIGO_CTRL_C || codigo == 130 ? cor(AMARELO, "INTERROMPIDO")
                        : cor(VERMELHO, "ERRO (código " + codigo + ")");
            }
            Instant modificado = Files.getLastModifiedTime(log).toInstant();
            return acao + " - " + situacao + " - " + cor(CINZA, tempoRelativo(modificado));
        } catch (IOException | RuntimeException e) {
            return cor(CINZA, "log ilegível");
        }
    }

    static String tempoRelativo(Instant instante) {
        long s = Math.max(0, Duration.between(instante, Instant.now()).getSeconds());
        if (s < 60) {
            return "agora";
        } else if (s < 3600) {
            return "há " + s / 60 + " min";
        } else if (s < 86400) {
            return "há " + s / 3600 + " h";
        }
        long dias = s / 86400;
        return "há " + dias + (dias == 1 ? " dia" : " dias");
    }

    /** Apaga os .log do projeto após confirmação. Log em uso por outra janela fica (o Windows bloqueia). */
    static void limparLogs(String projeto) {
        List<Path> arquivos = arquivosLog(projeto);
        if (arquivos.isEmpty()) {
            avisar("Nenhum log para limpar em " + pastaLogs(projeto));
            return;
        }
        cabecalho(projeto + " - Limpar logs",
                campo("Pasta", pastaLogs(projeto).toString()),
                campo("Arquivos", String.valueOf(arquivos.size())));
        System.out.println();
        System.out.print("  Apagar todos os logs deste projeto? (S/N): ");
        if (!lerLinha().trim().equalsIgnoreCase("S")) {
            avisar("Limpeza de logs cancelada.");
            return;
        }
        apagarLogs(projeto);
    }

    /** Apaga os .log do projeto e, se ficar vazia, a pasta. Logs em uso por outra janela ficam. */
    static void apagarLogs(String projeto) {
        int[] r = apagarLogsDaPasta(pastaLogs(projeto));
        avisarResultadoLimpeza(r[0], r[1]);
    }

    /** Apaga os .log da pasta e, se nada ficou em uso, a própria pasta. Retorna {apagados, emUso}. */
    static int[] apagarLogsDaPasta(Path pasta) {
        int apagados = 0;
        int emUso = 0;
        for (Path f : arquivosLog(pasta)) {
            try {
                Files.delete(f);
                apagados++;
            } catch (IOException e) {
                emUso++;
            }
        }
        if (emUso == 0) {
            try {
                Files.deleteIfExists(pasta);
            } catch (IOException e) {
                // pasta com outros arquivos: fica
            }
        }
        return new int[] {apagados, emUso};
    }

    static void avisarResultadoLimpeza(int apagados, int emUso) {
        avisarOk(apagados + " log(s) apagado(s).");
        if (emUso > 0) {
            avisar(emUso + " log(s) não apagado(s): em uso por um comando rodando em outra janela.");
        }
    }

    /** Subpastas de logs\ (uma por projeto, inclusive de projetos já excluídos do cadastro). */
    static List<Path> pastasLog() {
        if (!Files.isDirectory(LOGS)) {
            return List.of();
        }
        try (Stream<Path> s = Files.list(LOGS)) {
            return s.filter(Files::isDirectory).sorted().toList();
        } catch (IOException e) {
            return List.of();
        }
    }

    static List<Path> todosLogs() {
        return pastasLog().stream().flatMap(d -> arquivosLog(d).stream()).toList();
    }

    /** Apaga os .log de todas as pastas de logs\ após confirmação. */
    static void limparTodosLogs() {
        int total = todosLogs().size();
        if (total == 0) {
            avisar("Nenhum log para limpar em " + LOGS);
            return;
        }
        cabecalho("Limpar logs de todos os projetos",
                campo("Pasta", LOGS.toString()),
                campo("Arquivos", String.valueOf(total)));
        System.out.println();
        System.out.print("  Apagar os logs de TODOS os projetos? (S/N): ");
        if (!lerLinha().trim().equalsIgnoreCase("S")) {
            avisar("Limpeza de logs cancelada.");
            return;
        }
        int apagados = 0;
        int emUso = 0;
        for (Path pasta : pastasLog()) {
            int[] r = apagarLogsDaPasta(pasta);
            apagados += r[0];
            emUso += r[1];
        }
        avisarResultadoLimpeza(apagados, emUso);
    }

    // ---------- Utilitários ----------

    static String escolher(List<String> itens, String msgVazio, String titulo) {
        if (itens.isEmpty()) {
            avisarErro(msgVazio);
            return null;
        }
        if (itens.size() == 1) {
            return itens.get(0);
        }
        while (true) {
            cabecalho(titulo);
            System.out.println();
            for (int i = 0; i < itens.size(); i++) {
                opcao(String.valueOf(i + 1), itens.get(i), "");
            }
            rodape("Cancelar");
            int op = lerOpcao();
            if (op == 0) {
                return null;
            }
            if (op >= 1 && op <= itens.size()) {
                return itens.get(op - 1);
            }
            avisarErro("Opção inválida.");
        }
    }

    /** Coloca entre aspas quando há espaço ou caractere especial do cmd. */
    static String q(String s) {
        return s.matches(".*[\\s&()\\[\\]{}^=;!'+,~].*") ? "\"" + s + "\"" : s;
    }

    static String lerLinha() {
        try {
            return IN.nextLine();
        } catch (NoSuchElementException e) {
            System.exit(0);
            return "";
        }
    }

    /** Toda tela de opções termina com rodape() e passa por aqui; X sai de qualquer menu. */
    static int lerOpcao() {
        System.out.print("  Opção: ");
        String entrada = lerLinha().trim();
        if (entrada.equalsIgnoreCase("X")) {
            limparTela("DevRunner");
            System.out.println("Até logo.");
            System.exit(0);
        }
        try {
            return Integer.parseInt(entrada);
        } catch (NumberFormatException e) {
            return -1;
        }
    }
}
