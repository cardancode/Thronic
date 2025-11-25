import { GoogleGenAI, Type } from "@google/genai";
import { LevelSchema, LevelData } from "../types";

export const generateLevel = async (): Promise<LevelData | null> => {
  if (!process.env.API_KEY) {
    console.error("API Key not found");
    return null;
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `
        Genera un livello per un platform game 2D basato su griglia.
        Dimensioni griglia: 28 colonne x 16 righe.
        
        Simboli:
        '#' = Muro/Terreno solido.
        '.' = Aria/Spazio vuoto.
        '@' = Start (Punto di partenza Giocatore).
        '!' = Exit (Fine livello).
        '^' = Nemico (Si muove orizzontalmente, uccide al contatto).
        '*' = Collectible (Bonus opzionale).

        REGOLE FONDAMENTALI DI DESIGN (DA RISPETTARE ASSOLUTAMENTE):
        1. **GIOCABILITÀ**: Deve esserci un percorso valido e chiaro per andare da '@' a '!'. Non creare stanze chiuse o vicoli ciechi impossibili.
        2. **SAFETY ZONE**: L'area 4x4 attorno allo Start ('@') deve essere COMPLETAMENTE VUOTA da nemici ('^') e trappole. Il giocatore non deve morire appena spawna.
        3. **DISTANZA**: Posiziona '@' e '!' agli angoli opposti della mappa (es. Basso-Sinistra vs Alto-Destra). Mai vicini.
        4. **FISICA**: Il giocatore salta massimo 4 blocchi in orizzontale e 3 in verticale. Posiziona le piattaforme di conseguenza.
        5. **NEMICI**: Posiziona i nemici ('^') sopra piattaforme lunghe dove possono pattugliare. Non metterli fluttuanti nel nulla in spazi stretti.
        6. **STRUTTURA**: Crea piattaforme solide, non singoli blocchi sparsi a caso (rumore). Usa strutture logiche.
      `,
      config: {
        responseMimeType: "application/json",
        responseSchema: LevelSchema,
        systemInstruction: `Sei un Level Designer Senior esperto in platform "precision" come Celeste o Super Meat Boy. 
        Il tuo obiettivo è creare livelli stimolanti ma giusti.
        
        Linee guida per la generazione:
        - Inizia definendo il pavimento e i muri perimetrali.
        - Crea un percorso principale tortuoso ma percorribile.
        - Inserisci 6-10 nemici in posizioni strategiche (non sullo spawn).
        - Inserisci 5-8 collezionabili in posizioni rischiose (es. sopra spuntoni o baratri).
        - Assicurati che il giocatore abbia spazio per muoversi e prendere rincorsa.
        - Il livello NON deve essere impossibile.`,
        temperature: 0.7, // Abbassata leggermente per avere strutture più coerenti e meno caos
      },
    });

    const text = response.text;
    if (!text) return null;

    const data = JSON.parse(text);
    
    // Basic Validation
    const grid = data.grid;
    if (!Array.isArray(grid) || grid.length < 10) return null;

    // Post-Processing Check: Ensure Start and End exist
    let startFound = false;
    let endFound = false;
    
    for (const row of grid) {
      if (row.includes('@')) startFound = true;
      if (row.includes('!')) endFound = true;
    }

    if (!startFound || !endFound) {
        console.warn("Generated level missing Start or End. Regenerating logic would go here.");
        // Fallback: force modify the grid if AI failed strictly (simple patch)
        if (!startFound) grid[13] = grid[13].substring(0, 2) + "@" + grid[13].substring(3);
        if (!endFound) grid[2] = grid[2].substring(0, 25) + "!" + grid[2].substring(26);
    }

    return {
      id: `generated_${Date.now()}`,
      name: data.levelName || "AI Construct",
      grid: data.grid,
      description: data.difficulty || "AI Generated"
    };

  } catch (error) {
    console.error("Gemini Generation Error:", error);
    return null;
  }
};