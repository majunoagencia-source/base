export type ToolKey =
  "hydration" | "baker" | "cmv" | "price" | "yield" | "correction" | "cooking" | "density";
export const toolDefinitions: Array<{
  key: ToolKey;
  name: string;
  first: string;
  second: string;
  formula: string;
  unit: string;
  note: string;
}> = [
  {
    key: "hydration",
    name: "Hidratação de massas",
    first: "Água (g)",
    second: "Farinha total (g)",
    formula: "água ÷ farinha × 100",
    unit: "%",
    note: "Considere a água e farinha do pré-fermento. Gordura não conta como água; ovos e leite pedem cálculo específico da fração aquosa.",
  },
  {
    key: "baker",
    name: "Porcentagem do padeiro",
    first: "Ingrediente (g)",
    second: "Farinha total (g)",
    formula: "ingrediente ÷ farinha × 100",
    unit: "%",
    note: "A soma das farinhas representa 100%; os demais ingredientes são relativos a ela.",
  },
  {
    key: "cmv",
    name: "CMV percentual",
    first: "Custo dos insumos vendidos (R$)",
    second: "Receita de vendas (R$)",
    formula: "custo dos insumos vendidos ÷ vendas × 100",
    unit: "%",
    note: "Use o mesmo período. Para apurar CMV do estoque: estoque inicial + compras − estoque final. Não inclui todas as despesas operacionais.",
  },
  {
    key: "price",
    name: "Preço pela meta de CMV",
    first: "Custo dos ingredientes por porção (R$)",
    second: "Meta de CMV (%)",
    formula: "custo por porção ÷ (meta de CMV / 100)",
    unit: "R$",
    note: "Referência pelo custo de ingredientes. Não calcula lucro líquido: considere impostos, taxas, mão de obra, despesas e mercado antes de definir preço.",
  },
  {
    key: "yield",
    name: "Rendimento de limpeza",
    first: "Peso líquido limpo (g)",
    second: "Peso bruto comprado (g)",
    formula: "peso líquido ÷ peso bruto × 100",
    unit: "%",
    note: "Use a mesma unidade. Rendimento de limpeza não pode exceder 100%; hidratação e cocção são operações diferentes.",
  },
  {
    key: "correction",
    name: "Fator de correção",
    first: "Peso bruto comprado (g)",
    second: "Peso líquido limpo (g)",
    formula: "peso bruto ÷ peso líquido",
    unit: "vezes",
    note: "Usado para dimensionar compras antes das perdas de limpeza; fator mínimo 1.",
  },
  {
    key: "cooking",
    name: "Fator de cocção",
    first: "Peso após cocção (g)",
    second: "Peso líquido cru (g)",
    formula: "peso cozido ÷ peso cru",
    unit: "vezes",
    note: "Pode ser maior que 1 por absorção de água ou menor que 1 por perda. Registre o método usado.",
  },
  {
    key: "density",
    name: "Volume para massa",
    first: "Volume (ml)",
    second: "Densidade informada (g/ml)",
    formula: "volume × densidade",
    unit: "g",
    note: "Não existe conversão universal de xícara para gramas. Use densidade medida ou uma fonte confiável do ingrediente e temperatura.",
  },
];
export function calculateTool(key: ToolKey, first: number, second: number): number {
  if (!Number.isFinite(first) || !Number.isFinite(second) || first < 0 || second <= 0) {
    throw new Error(
      "Informe valores finitos: o primeiro deve ser não negativo e o segundo maior que zero.",
    );
  }
  if (key === "price" && second > 100) {
    throw new Error("A meta de CMV deve estar entre 0 e 100%.");
  }
  if (key === "yield" && first > second) {
    throw new Error("Peso limpo não pode superar o peso bruto no rendimento de limpeza.");
  }
  if (key === "correction" && first < second) {
    throw new Error("O peso bruto deve ser maior ou igual ao líquido.");
  }
  const result =
    key === "density"
      ? first * second
      : key === "price"
        ? first / (second / 100)
        : ["correction", "cooking"].includes(key)
          ? first / second
          : (first / second) * 100;
  if (!Number.isFinite(result)) {
    throw new Error("Resultado fora do intervalo numérico suportado.");
  }
  return result;
}
