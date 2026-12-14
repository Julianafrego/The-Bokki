# **The Bokki**
The Bokki é um aplicativo de cadernos digitais para desktop, com versão web disponível também, que permite criar cadernos personalizados e escrever livremente em suas páginas, organizando anotações por meio de caixas de texto posicionáveis e redimensionáveis.

Desenvolvido com Angular, TypeScript, Tauri e SQLite, o aplicativo prioriza o armazenamento local dos dados e uma experiência de escrita flexível, inspirada na liberdade dos cadernos físicos.

O projeto nasceu da vontade de reunir duas experiências que muitas ferramentas digitais separam: a produtividade da organização digital e a liberdade de personalizar um caderno. Tudo em um aplicativo local, que funciona **offline** e não depende de conta na nuvem.


## 📥 Disponibilidade

| Sistema | Status |
|---------|--------|
| Web     | ✅ Disponível |
| Windows | ✅ Disponível |
| Linux   | ✅ Disponível |
| macOS   | 🔜 Previsto para a próxima versão |

## ✨ Conceito

O The Bokki é uma **estante digital de cadernos pessoais**. Cada caderno tem suas páginas, e cada página é um espaço livre onde você escreve onde quiser.

Referências que inspiraram o projeto:

- **Cadernos físicos**: páginas, capas e personalização.
- **OneNote**: elementos posicionados livremente na página.
- **Obsidian / Markdown**: estruturação de texto e portabilidade.
- **Papelaria digital**: decoração e personalização visual.

## ✅ O que já funciona (versão atual)

- Criar vários cadernos e organizá-los em uma estante.
- Várias páginas por caderno.
- Visualização de uma página ou de duas páginas lado a lado.
- **Escrita livre**: clique em qualquer lugar da página e comece a escrever.
- Criar **várias caixas de texto** na mesma página.
- **Redimensionar** as caixas de texto.
- Funcionamento 100% offline, com dados salvos localmente.
- Instaladores para Windows e Linux.

## 🔜 Próxima versão
- Inserção de imagens nas páginas.
- Melhorias de usabilidade e experiência de uso.
- Reordenar páginas do caderno.
- Recursos de estilização de texto.
- Versão para macOS (recriação e novos testes).

## **📚 Funcionalidades Futuras**

⚠️ Estas funcionalidades representam a visão do produto e ainda não têm data prevista.

### **📖 Cadernos**

- Posicionar e redimencionar imagens nas páginas.
- Personalizar a aparência das folhas.

### **✍️ Edição de texto**

Cada área de texto funcionará como um editor de texto rico, com recursos como:

- Negrito, itálico, sublinhado e tachado.
- Cores e destaques no texto.
- Listas com marcadores e numeradas.
- Listas de tarefas.
- Citações e blocos de código.
- Código em linha.
- Links.

Novos recursos poderão ser adicionados conforme a evolução do editor.

### **🖱️ Elementos posicionáveis**

- Figurinhas.
- Imagens.
- Elementos decorativos.
- Outros elementos personalizados no futuro.

Cada elemento poderá ter sua própria posição e propriedades visuais, permitindo maior liberdade na organização das páginas.

### **🎀 Figurinhas e decorações (⚠️ Em planejamento e análise)**

- Pacotes de figurinhas.
- Diferentes tipos de figurinhas em cada pacote.
- Posicionamento livre nas páginas.
- Redimensionamento e rotação.
- Reutilização enquanto houver unidades disponíveis no inventário.
- Futuramente, elementos decorativos como washi tapes e outros itens de papelaria.

### ** 🔖Marcadores de páginas (⚠️ Em planejamento e análise)**

Possibilidade de marcar páginas importantes com marcadores personalizáveis, contendo:

- Referência da página.
- Cor.
- Nome ou etiqueta.

### **📝 Anotações rápidas (⚠️ Em planejamento e análise)**

Planeja-se que a tela inicial possua uma área dedicada a pequenas anotações e lembretes.

A proposta é oferecer:

- Anotações curtas.
- Itens marcáveis.
- Criação rápida.
- Acesso direto pela tela inicial.

Assim, espera-se que seja possível registrar pensamentos e lembretes sem precisar abrir um caderno.


## **🛠️ Tecnologias utilizadas**

### **Frontend**

- Angular
- TypeScript
- HTML
- CSS e Tailwind CSS

**Angular:** framework utilizado para desenvolver a interface e os componentes da aplicação.

**Tailwind CSS:** framework CSS baseado em classes utilitárias para estilização da interface.

### **Desktop**

- Tauri 2
- Rust

**Tauri 2:** framework responsável por empacotar o frontend Angular como uma aplicação desktop nativa.

**Rust:** utilizado pelo Tauri para funcionalidades nativas e integração com o sistema operacional.

### **Banco de dados**

- SQLite
- IndexedDB

**SQLite:** utilizado na versão desktop, integrado ao Tauri por meio do @tauri-apps/plugin-sql. Armazena localmente os dados dos cadernos, páginas e anotações no computador do usuário.

**IndexedDB:** utilizado na versão Web para armazenar os dados diretamente no navegador, permitindo executar a aplicação sem depender de um backend ou banco de dados remoto.

### **Editor de texto**

- Tiptap

Utilizado para implementar a edição de conteúdo dentro das caixas de texto posicionáveis. Permite trabalhar com o conteúdo de forma estruturada e oferece uma base extensível para a implementação de recursos de formatação e edição de texto rico.

## 🚀 Como rodar na sua máquina

### Pré-requisitos

- [Node.js](https://nodejs.org/) (versão LTS)
- [Rust](https://www.rust-lang.org/tools/install)
- Dependências do Tauri para o seu sistema: veja o [guia oficial](https://tauri.app/start/prerequisites/)

### Instalação

```bash
git clone https://github.com/SEU-USUARIO/SEU-REPOSITORIO.git
cd SEU-REPOSITORIO
npm install
```

### Rodando em modo de desenvolvimento

```bash
npm run tauri dev
```

### Gerando o instalador

```bash
npm run tauri build
```

Os instaladores ficam na pasta `src-tauri/target/release/bundle/`.


## **🎨 Prévia da interface**


### **Tela inicial**
<img width="1920" height="1002" alt="image" src="https://github.com/user-attachments/assets/9701c03b-a90c-40e7-b7d1-85e5ade3f69c" />

### **Caderno**
<img width="1920" height="1003" alt="image" src="https://github.com/user-attachments/assets/9061ca2e-5c60-447b-95db-2ce68c9680b1" />

<img width="1920" height="1007" alt="image" src="https://github.com/user-attachments/assets/6153c68c-9b48-4cda-9f6a-3e2f278e5cf4" />

<img width="1920" height="1003" alt="image" src="https://github.com/user-attachments/assets/b0870542-95e3-4dc1-afed-5f97e2c94f45" />

### **Tela criar caderno **
<img width="1920" height="1003" alt="image" src="https://github.com/user-attachments/assets/c97061f3-9d72-404c-9fd8-5831a0c1e6b7" />
