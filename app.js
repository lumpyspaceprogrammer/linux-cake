// Virtual Filesystem State
const defaultFS = () => ({
  "~": {
    type: "dir",
    children: {
      ".secret_recipe_note": {
        type: "file",
        content: "✨ Hidden Dotfile Found! Files starting with '.' hold your Linux settings."
      }
    }
  }
});

let fs = defaultFS();
let cwd = ["~"];
let cmdHistory = [];
let historyIndex = -1;
let freePlayMode = false;

let cakeConfig = {
  flavor: "classic-vanilla",
  promptIcon: "🧁",
  frostingColor: "#F8A5C2",
  sprinkles: []
};

// 6-Step Quest aligned with visual cake layers
const steps = [
  {
    badge: "STEP 1 OF 6 • ORIENTATION",
    title: "Look Around the Banquet Table",
    story: "Before tossing frosting, you need to know where you're standing! Check your current folder and uncover hidden dotfiles.",
    explanation: "<code>pwd</code> prints your current directory path, and <code>ls -la</code> lists every item—including hidden files starting with a dot (<code>.</code>).",
    commands: ["pwd", "ls -la"],
    completed: [false, false],
    onComplete: () => {
      document.getElementById("cake-plate").classList.add("visible");
      document.getElementById("cake-stage-tag").textContent = "Plate Ready";
      document.getElementById("cake-caption").innerHTML = "🍽️ Royal Blue plate set! Now let's prep our mixing bowl.";
      spawnSplatter("#4CE0F9", "🌙");
    }
  },
  {
    badge: "STEP 2 OF 6 • FOLDERS & NAVIGATION",
    title: "Prep Your Kitchen Bowl",
    story: "Let's create a dedicated <code>kitchen</code> folder for your cake ingredients and step inside it.",
    explanation: "<code>mkdir kitchen</code> creates a new folder, and <code>cd kitchen</code> moves your terminal into that folder.",
    commands: ["mkdir kitchen", "cd kitchen"],
    completed: [false, false],
    onComplete: () => {
      document.getElementById("cake-sponge").classList.add("visible");
      document.getElementById("cake-stage-tag").textContent = "Sponge Baked";
      document.getElementById("cake-caption").innerHTML = "🍰 Golden sponge layer placed! Next up: frosting & ingredients.";
      spawnSplatter("#FDE047", "⭐");
    }
  },
  {
    badge: "STEP 3 OF 6 • CREATING FILES",
    title: "Gather Your Ingredients",
    story: "Inside <code>~/kitchen</code>, create three blank files at once for your frosting config, sprinkle list, and baking script.",
    explanation: "<code>touch</code> creates empty files in a snap—you can pass multiple filenames separated by spaces!",
    commands: ["touch frosting.conf sprinkles.txt bake.sh"],
    completed: [false],
    onComplete: () => {
      document.getElementById("cake-frosting").classList.add("visible");
      document.getElementById("cake-stage-tag").textContent = "Frosted!";
      document.getElementById("cake-caption").innerHTML = "🧁 Pastel frosting piped! Time to toss on your custom sprinkles.";
      spawnSplatter("#FF3399", "🫧");
    }
  },
  {
    badge: "STEP 4 OF 6 • WRITING TO FILES",
    title: "Make Your Sprinkles",
    story: "Add crescent moons, stars, and pearls into <code>sprinkles.txt</code> right from the command line.",
    explanation: "<code>echo \"text\" >> file</code> appends text into a file without needing to open a text editor.",
    commands: ['echo "stars, moons, pearls" >> sprinkles.txt'],
    completed: [false],
    onComplete: () => {
      renderSprinkles(["🌙", "⭐", "🫧", "✨", "🌙", "⭐", "🫧", "✨"]);
      document.getElementById("cake-stage-tag").textContent = "Sprinkled!";
      document.getElementById("cake-caption").innerHTML = "✨ Moons, stars & pearls added! Let's customize the frosting flavor.";
      spawnSplatter("#A3E635", "🌙");
    }
  },
  {
    badge: "STEP 5 OF 6 • CONFIG FILES",
    title: "Whip Up Custom Frosting",
    story: "Open <code>frosting.conf</code> in the terminal editor <code>nano</code> to pick your favorite theme colors and prompt emoji.",
    explanation: "Linux apps are customized by editing plain-text config files. Pick a flavor preset or edit the text, then click <strong>Save & Apply</strong>!",
    commands: ["nano frosting.conf"],
    completed: [false],
    onComplete: () => {
      document.getElementById("cake-stage-tag").textContent = "Custom Glaze";
      document.getElementById("cake-caption").innerHTML = "🎨 Custom frosting applied! One final step to light the candles.";
      spawnSplatter("#FF3399", "⭐");
    }
  },
  {
    badge: "STEP 6 OF 6 • PERMISSIONS & SCRIPTS",
    title: "Light the Candles & Bake!",
    story: "By default, new script files aren't allowed to run as programs. Grant <code>bake.sh</code> execute permission and run it!",
    explanation: "<code>chmod +x bake.sh</code> makes the file executable, and <code>./bake.sh</code> runs your script to finish the cake.",
    commands: ["chmod +x bake.sh", "./bake.sh"],
    completed: [false, false],
    onComplete: () => {
      document.getElementById("cake-candles").classList.add("visible");
      document.getElementById("cake-stage-tag").textContent = "🎂 Fully Baked!";
      document.getElementById("cake-caption").innerHTML = "🎉 Bangarang! Your Linux Cake is baked & Open Kitchen is unlocked!";
      for (let i = 0; i < 6; i++) {
        setTimeout(() => {
          const colors = ["#FF3399", "#4CE0F9", "#A3E635", "#FDE047", "#F8A5C2"];
          const icons = ["🌙", "⭐", "🫧", "🍰"];
          spawnSplatter(colors[i % colors.length], icons[i % icons.length]);
        }, i * 140);
      }
      unlockFreePlay();
      setTimeout(openRecipeModal, 750);
    }
  }
];

let currentStep = 0;

// Helpers
function getDirNode(pathArr = cwd) {
  let node = fs["~"];
  for (let i = 1; i < pathArr.length; i++) {
    if (node && node.children && node.children[pathArr[i]]) {
      node = node.children[pathArr[i]];
    } else {
      return null;
    }
  }
  return node;
}

function getPathString() {
  return cwd.length === 1 ? "~" : "~/" + cwd.slice(1).join("/");
}

function updatePrompt() {
  const pathStr = getPathString();
  document.getElementById("terminal-prompt").textContent = `baker@linuxcake ${pathStr} ${cakeConfig.promptIcon} $`;
  document.getElementById("cwd-badge").textContent = pathStr;
}

function printLine(text, className = "") {
  const out = document.getElementById("terminal-output");
  const div = document.createElement("div");
  div.className = `term-line ${className}`;
  div.textContent = text;
  out.appendChild(div);
  out.scrollTop = out.scrollHeight;
}

function renderQuestUI() {
  if (freePlayMode) return;
  const step = steps[currentStep];
  document.getElementById("progress-pill").textContent = `Step ${currentStep + 1} / ${steps.length}`;
  document.getElementById("recipe-window-tag").textContent = `Level ${currentStep + 1}`;
  document.getElementById("step-badge").textContent = step.badge;
  document.getElementById("step-title").textContent = step.title;
  document.getElementById("step-story").innerHTML = step.story;
  document.getElementById("step-explanation").innerHTML = step.explanation;

  const list = document.getElementById("command-checklist");
  list.innerHTML = "";
  step.commands.forEach((cmd, idx) => {
    const item = document.createElement("div");
    item.className = `cmd-item ${step.completed[idx] ? "done" : ""}`;
    item.innerHTML = `<span>${step.completed[idx] ? "✅" : "⬜"}</span> <span>${cmd}</span>`;
    list.appendChild(item);
  });
}

function pasteHint() {
  if (freePlayMode) return;
  const step = steps[currentStep];
  const nextIdx = step.completed.findIndex(c => !c);
  if (nextIdx !== -1) {
    const input = document.getElementById("terminal-input");
    input.value = step.commands[nextIdx];
    input.focus();
  }
}

function showOops(message) {
  const banner = document.getElementById("oops-banner");
  document.getElementById("oops-text").innerHTML = message;
  banner.classList.add("show");
  spawnSplatter("#FDE047", "💥");
}

function hideOops() {
  document.getElementById("oops-banner").classList.remove("show");
}

// Gentle Oops Coach
function diagnoseMistake(rawCmd) {
  const trimmed = rawCmd.trim();
  if (trimmed === "sl" || trimmed === "LS" || trimmed === "lls") {
    return "Missed the bowl a tiny bit — did you mean <code>ls</code>?";
  }
  if (trimmed === "cd.." || trimmed === "cd~") {
    return "Linux needs a space between the command and folder: try <code>cd ..</code> or <code>cd ~</code>.";
  }
  if (trimmed.startsWith("rm -rf /")) {
    return "Kitchen safety rule: we never toss the whole kitchen in the trash!";
  }
  if (trimmed.startsWith("cd ")) {
    const target = trimmed.slice(3).trim();
    return `Couldn't find a folder named <code>${target}</code> here — run <code>ls</code> to see what's in this bowl!`;
  }
  if (trimmed.startsWith("cat ") || trimmed.startsWith("nano ")) {
    const file = trimmed.split(" ")[1];
    return `That ingredient (<code>${file}</code>) isn't in this folder yet — check <code>ls</code> or <code>cd ~/kitchen</code>!`;
  }
  return `Command <code>${trimmed.split(" ")[0]}</code> isn't in our recipe book yet — type <code>help</code> to see available kitchen tools!`;
}

// Command Execution Engine
function handleCommand(raw) {
  const trimmed = raw.trim();
  printLine(`${document.getElementById("terminal-prompt").textContent} ${raw}`, "cmd-echo");
  if (!trimmed) return;

  hideOops();
  cmdHistory.push(raw);
  historyIndex = cmdHistory.length;

  const dirNode = getDirNode();

  // Built-in commands
  if (trimmed === "help") {
    printLine("🍰 Available Kitchen Commands:", "info");
    printLine("  pwd                 - Show your current folder location");
    printLine("  ls / ls -la         - List files (and hidden dotfiles)");
    printLine("  mkdir <folder>      - Create a new folder");
    printLine("  cd <folder> | ..    - Move into a folder or go back up");
    printLine("  touch <files...>    - Create new empty files");
    printLine("  echo \"txt\" >> file  - Add toppings/text to a file");
    printLine("  cat <file>          - Read what's inside a file");
    printLine("  nano <file>         - Open the visual config editor");
    printLine("  chmod +x <file>     - Make a script executable");
    printLine("  ./<script>          - Run an executable script");
    printLine("  clear               - Wipe frosting off the terminal screen");
  } else if (trimmed === "clear") {
    document.getElementById("terminal-output").innerHTML = "";
  } else if (trimmed === "pwd") {
    printLine(`/home/baker${cwd.length > 1 ? "/" + cwd.slice(1).join("/") : ""}`, "info");
  } else if (trimmed === "ls" || trimmed === "ls -la" || trimmed === "ls -l") {
    const showHidden = trimmed.includes("-la");
    const entries = Object.keys(dirNode.children).filter(name => showHidden || !name.startsWith("."));
    if (entries.length === 0) {
      printLine("(empty bowl)", "muted");
    } else {
      entries.forEach(name => {
        const item = dirNode.children[name];
        const perms = item.type === "dir" ? "drwxr-xr-x" : (item.executable ? "-rwxr-xr-x" : "-rw-r--r--");
        const icon = item.type === "dir" ? "📁" : (item.executable ? "🚀" : "📄");
        if (trimmed === "ls") {
          printLine(`${icon} ${name}`);
        } else {
          printLine(`${perms}  baker  ${icon} ${name}`, item.executable ? "success" : "");
        }
      });
    }
  } else if (trimmed.startsWith("mkdir ")) {
    const folderName = trimmed.slice(6).trim();
    if (!folderName) {
      showOops("Tell <code>mkdir</code> what to name your folder, like <code>mkdir kitchen</code>!");
    } else if (dirNode.children[folderName]) {
      printLine(`Folder '${folderName}' already exists!`, "muted");
    } else {
      dirNode.children[folderName] = { type: "dir", children: {} };
      printLine(`✨ Created folder '${folderName}'`, "success");
    }
  } else if (trimmed === "cd" || trimmed === "cd ~") {
    cwd = ["~"];
    updatePrompt();
  } else if (trimmed === "cd ..") {
    if (cwd.length > 1) cwd.pop();
    updatePrompt();
  } else if (trimmed.startsWith("cd ")) {
    const target = trimmed.slice(3).trim().replace(/\/$/, "");
    if (target === "~/kitchen" && fs["~"].children["kitchen"]) {
      cwd = ["~", "kitchen"];
      updatePrompt();
    } else if (dirNode.children[target] && dirNode.children[target].type === "dir") {
      cwd.push(target);
      updatePrompt();
    } else {
      showOops(diagnoseMistake(trimmed));
      return;
    }
  } else if (trimmed.startsWith("touch ")) {
    const files = trimmed.slice(6).trim().split(/\s+/);
    files.forEach(f => {
      if (!dirNode.children[f]) {
        const defaultContent = f === "frosting.conf"
          ? `# Linux Cake Frosting Config\nFLAVOR="${cakeConfig.flavor}"\nPROMPT_ICON="${cakeConfig.promptIcon}"\nFROSTING_COLOR="${cakeConfig.frostingColor}"\n`
          : f === "bake.sh"
          ? `#!/bin/bash\necho "🎂 Baking your custom Linux Cake..."\n`
          : "";
        dirNode.children[f] = { type: "file", content: defaultContent, executable: false };
      }
    });
    printLine(`✨ Prepped: ${files.join(", ")}`, "success");
  } else if (trimmed.includes(">>")) {
    const parts = trimmed.split(">>");
    const rawText = parts[0].replace(/^echo\s+/, "").replace(/^["']|["']$/g, "").trim();
    const targetFile = (parts[1] || "").trim();
    if (!targetFile) {
      showOops('Tell <code>&gt;&gt;</code> which file to toss sprinkles into, like <code>echo "stars, moons, pearls" &gt;&gt; sprinkles.txt</code>!');
      return;
    }
    if (!dirNode.children[targetFile]) {
      dirNode.children[targetFile] = { type: "file", content: "", executable: false };
    }
    dirNode.children[targetFile].content += (dirNode.children[targetFile].content ? "\n" : "") + rawText;
    printLine(`✨ Tossed "${rawText}" into ${targetFile}!`, "success");
    if (targetFile === "sprinkles.txt") {
      const extraSprinkles = ["🌙", "⭐", "🫧", "✨"];
      renderSprinkles(extraSprinkles, true);
    }
  } else if (trimmed.startsWith("cat ")) {
    const targetFile = trimmed.slice(4).trim();
    if (dirNode.children[targetFile] && dirNode.children[targetFile].type === "file") {
      printLine(dirNode.children[targetFile].content || "(empty file)", "info");
    } else {
      showOops(diagnoseMistake(trimmed));
      return;
    }
  } else if (trimmed.startsWith("nano ")) {
    const targetFile = trimmed.slice(5).trim();
    if (!dirNode.children[targetFile]) {
      dirNode.children[targetFile] = {
        type: "file",
        content: `# Linux Cake Frosting Config\nFLAVOR="${cakeConfig.flavor}"\nPROMPT_ICON="${cakeConfig.promptIcon}"\nFROSTING_COLOR="${cakeConfig.frostingColor}"\n`,
        executable: false
      };
    }
    openNano(targetFile, dirNode.children[targetFile]);
  } else if (trimmed.startsWith("chmod +x ")) {
    const targetFile = trimmed.slice(9).trim();
    if (dirNode.children[targetFile] && dirNode.children[targetFile].type === "file") {
      dirNode.children[targetFile].executable = true;
      printLine(`🚀 ${targetFile} is now executable!`, "success");
    } else {
      showOops(diagnoseMistake(trimmed));
      return;
    }
  } else if (trimmed.startsWith("./")) {
    const targetFile = trimmed.slice(2).trim();
    const fileObj = dirNode.children[targetFile];
    if (!fileObj) {
      showOops(diagnoseMistake(trimmed));
      return;
    }
    if (!fileObj.executable) {
      showOops(`Permission denied! Run <code>chmod +x ${targetFile}</code> first so Linux knows it's safe to run.`);
      return;
    }
    printLine("🔥 Lighting the candles...", "info");
    printLine("🎂 SUCCESS! Your custom Linux Cake recipe is compiled and ready!", "success");
    if (freePlayMode) openRecipeModal();
  } else {
    showOops(diagnoseMistake(trimmed));
    return;
  }

  checkQuestProgress(trimmed);
}

function checkQuestProgress(executedCmd) {
  if (freePlayMode) return;
  const step = steps[currentStep];
  const normalize = s => s.replace(/\s+/g, " ").trim();

  step.commands.forEach((reqCmd, idx) => {
    if (normalize(executedCmd) === normalize(reqCmd)) {
      step.completed[idx] = true;
    }
  });

  renderQuestUI();

  if (step.completed.every(Boolean)) {
    printLine(`🎉 Completed ${step.badge}!`, "success");
    step.onComplete();
    if (currentStep < steps.length - 1) {
      currentStep++;
      setTimeout(renderQuestUI, 350);
    }
  }
}

// Visual Sprinkles & Splatters
function renderSprinkles(icons, append = false) {
  const container = document.getElementById("cake-sprinkles");
  if (!append) container.innerHTML = "";
  icons.forEach((icon, i) => {
    const span = document.createElement("span");
    span.className = "sprinkle-piece";
    span.textContent = icon;
    span.style.left = `${12 + ((i * 19 + Math.random() * 14) % 132)}px`;
    span.style.top = `${4 + (Math.random() * 18)}px`;
    span.style.transform = `rotate(${Math.floor(Math.random() * 60 - 30)}deg)`;
    container.appendChild(span);
  });
}

function spawnSplatter(color, emoji) {
  const layer = document.getElementById("splatter-layer");
  const splat = document.createElement("div");
  splat.className = "splat-item";
  splat.style.left = `${Math.random() * 88 + 4}%`;
  splat.style.top = `${Math.random() * 82 + 6}%`;
  splat.innerHTML = `
    <svg width="78" height="78" viewBox="0 0 100 100">
      <path fill="${color}" d="M48,12 C58,10 64,22 74,20 C84,18 92,28 86,38 C80,48 94,56 86,66 C78,76 66,70 58,82 C50,94 36,88 32,76 C28,64 12,68 12,56 C12,44 24,40 20,28 C16,16 38,14 48,12 Z"/>
      <text x="50" y="57" font-size="26" text-anchor="middle">${emoji}</text>
    </svg>
  `;
  layer.appendChild(splat);
  if (layer.children.length > 18) {
    layer.removeChild(layer.firstChild);
  }
}

// Inline Nano Editor
let activeNanoFile = null;
let activeNanoName = "";

function openNano(name, fileObj) {
  activeNanoFile = fileObj;
  activeNanoName = name;
  document.getElementById("nano-filename").textContent = name;
  document.getElementById("nano-textarea").value = fileObj.content;
  document.getElementById("nano-overlay").style.display = "flex";
  document.getElementById("nano-textarea").focus();
}

function applyFlavorPreset(preset) {
  const presets = {
    "hook-chaos": {
      flavor: "Hook Food-Fight Chaos",
      icon: "🍰",
      color: "#FF3399"
    },
    "bubblegum-moon": {
      flavor: "Bubblegum Crescent Moon",
      icon: "🌙",
      color: "#F8A5C2"
    },
    "electric-sky": {
      flavor: "Electric Sky Star",
      icon: "⭐",
      color: "#4CE0F9"
    }
  };
  const chosen = presets[preset];
  if (!chosen) return;
  document.getElementById("nano-textarea").value =
    `# Linux Cake Frosting Config\nFLAVOR="${chosen.flavor}"\nPROMPT_ICON="${chosen.icon}"\nFROSTING_COLOR="${chosen.color}"\n`;
}

function saveNano() {
  if (!activeNanoFile) return;
  const text = document.getElementById("nano-textarea").value;
  activeNanoFile.content = text;

  const flavorMatch = text.match(/FLAVOR="([^"]+)"/);
  const iconMatch = text.match(/PROMPT_ICON="([^"]+)"/);
  const colorMatch = text.match(/FROSTING_COLOR="([^"]+)"/);

  if (flavorMatch) {
    cakeConfig.flavor = flavorMatch[1];
    document.getElementById("flavor-pill").textContent = `Frosting: ${cakeConfig.flavor}`;
  }
  if (iconMatch) {
    cakeConfig.promptIcon = iconMatch[1];
    updatePrompt();
  }
  if (colorMatch) {
    cakeConfig.frostingColor = colorMatch[1];
    document.getElementById("cake-frosting").style.background = cakeConfig.frostingColor;
  }

  closeNano();
  printLine(`💾 Saved ${activeNanoName} and updated live frosting!`, "success");
  checkQuestProgress(`nano ${activeNanoName}`);
}

function closeNano() {
  document.getElementById("nano-overlay").style.display = "none";
  focusInput();
}

// Open Kitchen & Recipe Card
function unlockFreePlay() {
  freePlayMode = true;
  document.getElementById("mode-pill").textContent = "Open Kitchen";
  document.getElementById("mode-pill").style.background = "#A3E635";
  document.getElementById("progress-pill").textContent = "🎂 Baked!";
  document.getElementById("quest-view").style.display = "none";
  document.getElementById("freeplay-view").style.display = "block";
  document.getElementById("recipe-window-title").textContent = "🍰 Open Kitchen Sandbox";
  document.getElementById("recipe-window-tag").textContent = "Free Play";
}

function openRecipeModal() {
  const summaryEl = document.getElementById("recipe-summary");
  if (summaryEl) {
    const kitchenDir = fs["~"]?.children?.kitchen?.children || {};
    const sprinklesText = kitchenDir["sprinkles.txt"]?.content || "stars, moons, pearls";
    summaryEl.innerHTML = `
      <p><strong>Flavor:</strong> ${cakeConfig.flavor}</p>
      <p><strong>Prompt Badge:</strong> ${cakeConfig.promptIcon}</p>
      <p><strong>Frosting Hex:</strong> <code>${cakeConfig.frostingColor}</code></p>
      <p><strong>Toppings:</strong> ${sprinklesText}</p>
    `;
  }
  const modal = document.getElementById("recipe-modal");
  if (modal) modal.style.display = "flex";
}

function closeRecipeModal() {
  const modal = document.getElementById("recipe-modal");
  if (modal) modal.style.display = "none";
  focusInput();
}

function resetGame() {
  fs = defaultFS();
  cwd = ["~"];
  cmdHistory = [];
  historyIndex = -1;
  freePlayMode = false;
  currentStep = 0;

  cakeConfig = {
    flavor: "classic-vanilla",
    promptIcon: "🧁",
    frostingColor: "#F8A5C2",
    sprinkles: []
  };

  steps.forEach(step => {
    step.completed = step.completed.map(() => false);
  });

  ["cake-plate", "cake-sponge", "cake-frosting", "cake-candles"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.remove("visible");
  });

  const frostingEl = document.getElementById("cake-frosting");
  if (frostingEl) frostingEl.style.background = cakeConfig.frostingColor;

  const sprinklesEl = document.getElementById("cake-sprinkles");
  if (sprinklesEl) sprinklesEl.innerHTML = "";

  const splatterEl = document.getElementById("splatter-layer");
  if (splatterEl) splatterEl.innerHTML = "";

  document.getElementById("cake-stage-tag").textContent = "Empty Table";
  document.getElementById("cake-caption").innerHTML = "🍽️ Run your first commands to set the table!";
  document.getElementById("flavor-pill").textContent = `Frosting: ${cakeConfig.flavor}`;
  document.getElementById("mode-pill").textContent = "Quest Mode";
  document.getElementById("mode-pill").style.background = "";
  document.getElementById("quest-view").style.display = "block";
  document.getElementById("freeplay-view").style.display = "none";
  document.getElementById("recipe-window-title").textContent = "📜 Recipe Quest";
  document.getElementById("terminal-output").innerHTML = "";

  closeRecipeModal();
  hideOops();
  updatePrompt();
  renderQuestUI();
  printLine("🍰 Welcome to Linux Cake! Type 'help' or follow Step 1 to start baking.", "info");
  focusInput();
}

function focusInput() {
  const input = document.getElementById("terminal-input");
  if (input) input.focus();
}

// Terminal Input & Command History Listeners
document.addEventListener("DOMContentLoaded", () => {
  const input = document.getElementById("terminal-input");
  if (input) {
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        const val = input.value;
        input.value = "";
        handleCommand(val);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (historyIndex > 0) {
          historyIndex--;
          input.value = cmdHistory[historyIndex];
        }
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        if (historyIndex < cmdHistory.length - 1) {
          historyIndex++;
          input.value = cmdHistory[historyIndex];
        } else {
          historyIndex = cmdHistory.length;
          input.value = "";
        }
      }
    });
  }

  updatePrompt();
  renderQuestUI();
  printLine("🍰 Welcome to Linux Cake! Type 'help' or follow Step 1 to start baking.", "info");
  focusInput();
});
