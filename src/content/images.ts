import capa from "@/assets/capa-moqueca.jpg";
import feijao from "@/assets/feijao-fogao-lenha.jpg";
import ingredientes from "@/assets/ingredientes-brasileiros.jpg";
import paoDeQueijo from "@/assets/pao-de-queijo.jpg";
import faca from "@/assets/tecnica-faca.jpg";
import mesa from "@/assets/conversa-mesa.jpg";
import type { ImageRef } from "./types";

export const images = {
  capa: {
    src: capa,
    width: 1600,
    height: 1008,
    alt: "Moqueca em panela de barro com camarões, peixe e coentro sobre mesa de madeira, com limões e pimentas ao redor",
  },
  feijao: {
    src: feijao,
    width: 1200,
    height: 912,
    alt: "Mãos mexendo feijão preto em panela de ferro sobre fogão a lenha aceso",
  },
  ingredientes: {
    src: ingredientes,
    width: 1200,
    height: 912,
    alt: "Vista de cima de mandioca, caju, jabuticaba, pequi, castanha-do-pará e farinha de mandioca sobre linho",
  },
  paoDeQueijo: {
    src: paoDeQueijo,
    width: 1200,
    height: 912,
    alt: "Pães de queijo dourados recém-saídos do forno em assadeira",
  },
  faca: {
    src: faca,
    width: 1200,
    height: 912,
    alt: "Cozinheiro fatiando cebola com faca de chef sobre tábua de madeira",
  },
  mesa: {
    src: mesa,
    width: 1200,
    height: 912,
    alt: "Mesa longa com pratos brasileiros sendo compartilhados à luz do fim de tarde",
  },
} satisfies Record<string, ImageRef>;
