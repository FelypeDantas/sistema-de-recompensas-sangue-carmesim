const STORAGE_KEY = "universoCarmesim_recompensas_v1";
    const form = document.getElementById("entryForm");
    const nameInput = document.getElementById("personName");
    const typeInput = document.getElementById("personType");
    const dateInput = document.getElementById("sundayDate");
    const weekPreview = document.getElementById("weekPreview");
    const toast = document.getElementById("toast");
    let records = loadRecords();

    function loadRecords() {
      try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
        return Array.isArray(saved) ? saved : [];
      } catch { return []; }
    }
    function saveRecords() {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
    }
    function parseLocalDate(value) {
      const [year, month, day] = value.split("-").map(Number);
      return new Date(year, month - 1, day, 12);
    }
    function formatDate(date) {
      return date.toLocaleDateString("pt-BR");
    }
    function getWeek(dateValue) {
      const sunday = parseLocalDate(dateValue);
      const saturday = new Date(sunday);
      saturday.setDate(sunday.getDate() + 6);
      return { sunday, saturday };
    }
    function updateWeekPreview() {
      if (!dateInput.value) {
        weekPreview.textContent = "Selecione o domingo para visualizar a semana.";
        return;
      }
      const { sunday, saturday } = getWeek(dateInput.value);
      if (sunday.getDay() !== 0) {
        weekPreview.textContent = "A data escolhida não é um domingo. Selecione o domingo que inicia a grade.";
        return;
      }
      weekPreview.textContent = `Semana: ${formatDate(sunday)} a ${formatDate(saturday)}`;
    }
    dateInput.addEventListener("change", updateWeekPreview);

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const name = nameInput.value.trim();
      const type = typeInput.value;
      const date = dateInput.value;
      if (!name || !date) return;
      const sunday = parseLocalDate(date);
      if (sunday.getDay() !== 0) {
        toast.textContent = "A data precisa ser um domingo.";
        toast.style.color = "var(--danger)";
        return;
      }
      const keyName = name.toLocaleLowerCase("pt-BR");
      const duplicate = records.some(r =>
        r.name.trim().toLocaleLowerCase("pt-BR") === keyName &&
        r.type === type && r.sunday === date
      );
      if (duplicate) {
        toast.textContent = "Essa pessoa já foi registrada nessa grade.";
        toast.style.color = "var(--danger)";
        return;
      }
      records.push({ id: (crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random())), name, type, sunday: date });
      saveRecords();
      render();
      form.reset();
      weekPreview.textContent = "Selecione o domingo para visualizar a semana.";
      toast.textContent = "Registro adicionado com sucesso!";
      toast.style.color = "var(--green)";
      nameInput.focus();
    });

    function groupedPeople() {
      const map = new Map();
      records.forEach(record => {
        const key = `${record.type}|${record.name.trim().toLocaleLowerCase("pt-BR")}`;
        if (!map.has(key)) map.set(key, { name: record.name, type: record.type, count: 0 });
        map.get(key).count++;
      });
      return [...map.values()].sort((a,b) => a.name.localeCompare(b.name, "pt-BR"));
    }

    function renderSummary() {
      const body = document.getElementById("summaryBody");
      const query = document.getElementById("searchPeople").value.trim().toLocaleLowerCase("pt-BR");
      const people = groupedPeople().filter(p => p.name.toLocaleLowerCase("pt-BR").includes(query));
      body.innerHTML = "";
      document.getElementById("summaryEmpty").style.display = people.length ? "none" : "block";
      people.forEach(person => {
        const target = person.type === "membro" ? 5 : 7;
        const rewards = Math.floor(person.count / target);
        const remainder = person.count % target;
        const percent = (remainder / target) * 100;
        const tr = document.createElement("tr");
        tr.innerHTML = `
          <td><strong></strong></td>
          <td><span class="tag ${person.type === "adm" ? "admin" : "member"}">${person.type === "adm" ? "ADM" : "Membro"}</span></td>
          <td>${person.count}</td>
          <td class="progress">${remainder}/${target} para a próxima
            <div class="progress-line"><i style="width:${percent}%"></i></div>
          </td>
          <td class="reward">${rewards}</td>`;
        tr.querySelector("strong").textContent = person.name;
        body.appendChild(tr);
      });
    }

    function renderHistory() {
      const body = document.getElementById("historyBody");
      body.innerHTML = "";
      const sorted = [...records].sort((a,b) => b.sunday.localeCompare(a.sunday) || a.name.localeCompare(b.name, "pt-BR"));
      document.getElementById("historyEmpty").style.display = sorted.length ? "none" : "block";
      sorted.forEach(record => {
        const { sunday, saturday } = getWeek(record.sunday);
        const tr = document.createElement("tr");
        tr.innerHTML = `
          <td class="person"></td>
          <td><span class="tag ${record.type === "adm" ? "admin" : "member"}">${record.type === "adm" ? "ADM" : "Membro"}</span></td>
          <td>${formatDate(sunday)}</td>
          <td>${formatDate(sunday)} a ${formatDate(saturday)}</td>
          <td><button class="danger" type="button">Excluir</button></td>`;
        tr.querySelector(".person").textContent = record.name;
        tr.querySelector("button").addEventListener("click", () => {
          if (!confirm(`Excluir o registro de ${record.name} da semana de ${formatDate(sunday)}?`)) return;
          records = records.filter(item => item.id !== record.id);
          saveRecords();
          render();
          toast.textContent = "Registro excluído.";
          toast.style.color = "var(--green)";
        });
        body.appendChild(tr);
      });
    }

    function renderStats() {
      document.getElementById("peopleCount").textContent = groupedPeople().length;
      document.getElementById("recordCount").textContent = records.length;
      const rewards = groupedPeople().reduce((sum, p) => sum + Math.floor(p.count / (p.type === "adm" ? 7 : 5)), 0);
      document.getElementById("rewardCount").textContent = rewards;
    }
    function render() { renderStats(); renderSummary(); renderHistory(); }

    document.getElementById("searchPeople").addEventListener("input", renderSummary);
    document.getElementById("exportButton").addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(records, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "backup-universo-carmesim-recompensas.json";
      link.click();
      URL.revokeObjectURL(url);
    });

    // Sugere o domingo mais recente como data inicial.
    const today = new Date();
    const lastSunday = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 12);
    lastSunday.setDate(lastSunday.getDate() - lastSunday.getDay());
    dateInput.value = `${lastSunday.getFullYear()}-${String(lastSunday.getMonth()+1).padStart(2,"0")}-${String(lastSunday.getDate()).padStart(2,"0")}`;
    updateWeekPreview();
    render();