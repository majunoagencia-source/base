import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Heart, Clock3, ChevronLeft, ChevronRight, CookingPot, Check } from "lucide-react";
import { getSupabase } from "../lib/supabase";
import { recipes, scaledQuantity, secondsRemaining } from '../lib/recipes';
import type { Recipe } from '../lib/recipes';
import "../styles/base-recipes.css";

type Timer = { key: number; title: string; deadline: number };

function TimerDisplay({ timers, remove }: { timers: Array<Timer>; remove: (key: number) => void }): ReactNode {
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (timers.length === 0) { return; }
    const interval = window.setInterval(() =>{  setNow(Date.now()); }, 250);
    setNow(Date.now());
    return () =>{  window.clearInterval(interval); };
  }, [timers]);
  return <div className="br-timers">{timers.map((timer) => {
    const seconds = secondsRemaining(timer.deadline, now === 0 ? timer.deadline : now);
    const display = String(Math.floor(seconds / 60)).padStart(2,"0") + ":" + String(seconds % 60).padStart(2,"0");
    return <div key={timer.key} className="br-timer"><span>{timer.title}</span><strong>{seconds === 0 ? "Tempo concluído" : display}</strong><button type="button" onClick={() =>{  remove(timer.key); }}>Remover</button></div>;
  })}</div>;
}

function RecipeCard({ recipe, saved, signedIn, toggle, busy }: { recipe: Recipe; saved: boolean; signedIn: boolean; toggle: () => void; busy: boolean }): ReactNode {
  const [servings, setServings] = useState(recipe.servings);
  const [ingredients, setIngredients] = useState<Array<number>>([]);
  const [done, setDone] = useState<Array<number>>([]);
  const [mode, setMode] = useState(false);
  const [step, setStep] = useState(0);
  const [timers, setTimers] = useState<Array<Timer>>([]);
  const current = recipe.steps[step];
  function toggleCheck(list: Array<number>, index: number, setter: (values: Array<number>) => void): void {
    setter(list.includes(index) ? list.filter((item) => item !== index) : [...list, index]);
  }
  function startTimer(index: number): void {
    const item = recipe.steps[index];
    if (item === undefined || item.seconds <= 0) { return; }
    setTimers((previous) => [...previous.filter((timer) => timer.key !== index), { key:index,title:item.title,deadline:Date.now()+item.seconds*1000 }]);
  }
  return <article className="base-article br-card" id={recipe.slug}>
    <img className="base-photo" src={"/base/"+recipe.image+".jpg"} alt={recipe.title} loading="lazy" width={720} height={405} />
    <div className="br-meta"><Clock3 size={15}/><span>{recipe.total} · {recipe.difficulty}</span></div>
    <h3>{recipe.title}</h3><p>{recipe.description}</p>
    {signedIn ? <button className="br-favorite" type="button" aria-pressed={saved} disabled={busy} onClick={toggle}><Heart size={17} fill={saved ? "currentColor" : "none"}/>{saved ? "Salva no caderno" : "Salvar receita"}</button> : <a className="br-favorite" href="/membros"><Heart size={17}/>Entrar para salvar</a>}
    <details className="base-recipe-detail"><summary>Ver receita completa</summary>
      <div className="br-portion"><div><span>Rendimento</span><strong>{servings} {recipe.yieldLabel}</strong></div><button type="button" aria-label="Diminuir rendimento" disabled={servings<=1} onClick={()=>{ setServings((n)=>Math.max(1,n-1)); }}>−</button><button type="button" aria-label="Aumentar rendimento" disabled={servings>=100} onClick={()=>{ setServings((n)=>Math.min(100,n+1)); }}>+</button></div>
      <p className="base-note">Quantidades ajustáveis. Tempos, temperatura e ingredientes a gosto não são recalculados automaticamente.</p>
      <h4>Ingredientes · {ingredients.length}/{recipe.ingredients.length}</h4>
      {recipe.ingredients.map((item,index)=><label className="base-check" key={item.name}><input type="checkbox" checked={ingredients.includes(index)} onChange={()=>{ toggleCheck(ingredients,index,setIngredients); }}/><span>{item.name}</span><strong>{scaledQuantity(item.quantity,servings,recipe.servings)} {item.unit}</strong></label>)}
      <button type="button" className="br-primary" onClick={()=>{ setMode(!mode); }}><CookingPot size={18}/>{mode ? "Voltar à lista de etapas" : "Iniciar modo cozinha"}</button>
      {mode && current !== undefined ? <div className="br-kitchen"><div className="br-meta">MODO COZINHA · {step+1}/{recipe.steps.length}</div><progress max={recipe.steps.length} value={done.length}/><h3>{current.title}</h3><p>{current.description}</p>{current.seconds>0 ? <button type="button" className="br-secondary" onClick={()=>{ startTimer(step); }}><Clock3 size={16}/>Iniciar ou reiniciar cronômetro</button> : null}<button type="button" className="br-secondary" aria-pressed={done.includes(step)} onClick={()=>{ toggleCheck(done,step,setDone); }}><Check size={16}/>{done.includes(step) ? "Etapa concluída" : "Marcar como concluída"}</button><div className="br-step-nav"><button type="button" disabled={step===0} onClick={()=>{ setStep((n)=>n-1); }}><ChevronLeft size={18}/>Anterior</button><button type="button" disabled={step===recipe.steps.length-1} onClick={()=>{ setStep((n)=>n+1); }}>Próxima<ChevronRight size={18}/></button></div>{done.length===recipe.steps.length ? <p role="status">Todas as etapas concluídas!</p> : null}</div> : <div><h4>Preparo</h4>{recipe.steps.map((item,index)=><div key={item.title}><label className="base-check"><input type="checkbox" checked={done.includes(index)} onChange={()=>{ toggleCheck(done,index,setDone); }}/><span><b>{index+1}. {item.title}</b><br/>{item.description}</span></label>{item.seconds>0 ? <button type="button" className="br-secondary" onClick={()=>{ startTimer(index); }}><Clock3 size={15}/>Cronômetro</button> : null}</div>)}</div>}
      <TimerDisplay timers={timers} remove={(key)=>{ setTimers((previous)=>previous.filter((timer)=>timer.key!==key)); }}/>
      <div className="br-tip"><b>Por que funciona?</b><p>{recipe.tip}</p></div><p className="base-note">Alergênicos: {recipe.allergens}</p><p className="base-note">Receita demonstrativa, ainda não validada em cozinha experimental. Cronômetros funcionam com a página aberta; não substituem a verificação do ponto.</p>
    </details>
  </article>;
}

export function RecipeLibrary(): ReactNode {
  const [userId,setUserId]=useState<string|null>(null);
  const [saved,setSaved]=useState<Array<string>>([]);
  const [notice,setNotice]=useState("");
  const [pending,setPending]=useState(false);
  useEffect(()=>{
    try {
      const client=getSupabase();
      const {data}=client.auth.onAuthStateChange((_event,session)=>{ setUserId(session?.user.id??null); });
      return ()=>{ data.subscription.unsubscribe(); };
    } catch {setNotice("A conexão com a conta BASE está indisponível.");return;}
  },[]);
  useEffect(()=>{
    let active=true;
    setSaved([]);
    if(userId===null){return ()=>{active=false;};}
    async function load():Promise<void>{
      try{
        const result=await getSupabase().from("favorites").select("slug").eq("user_id",userId).eq("kind","receita");
        if(result.error!==null){throw new Error(result.error.message);}
        const slugs=(result.data??[]).map((item)=>String(item.slug));
        if(active){setSaved(slugs);}
      }catch{if(active){setNotice("Não foi possível carregar o caderno de receitas.");}}
    }
    void load();return ()=>{active=false;};
  },[userId]);
  async function toggle(recipe:Recipe):Promise<void>{
    if(userId===null||pending){return;}
    setPending(true);setNotice("");
    try{
      const client=getSupabase();
      const already=saved.includes(recipe.slug);
      const result=already?await client.from("favorites").delete().eq("user_id",userId).eq("kind","receita").eq("slug",recipe.slug):await client.from("favorites").upsert({user_id:userId,kind:"receita",slug:recipe.slug,title:recipe.title},{onConflict:"user_id,kind,slug"});
      if(result.error!==null){throw new Error(result.error.message);}
      setSaved((previous)=>already?previous.filter((slug)=>slug!==recipe.slug):[...previous,recipe.slug]);
      setNotice(already?"Receita removida do caderno.":"Receita salva no seu caderno.");
    }catch{setNotice("Não foi possível alterar o favorito. Tente novamente.");}finally{setPending(false);}
  }
  return <><div className="br-library-head"><p className="base-note">Receitas da edição de apresentação.</p><a href="/membros">Meu caderno de receitas</a></div>{notice.length>0?<p role="status">{notice}</p>:null}<div className="base-three">{recipes.map((recipe)=><RecipeCard key={recipe.slug} recipe={recipe} saved={saved.includes(recipe.slug)} signedIn={userId!==null} busy={pending} toggle={()=>{void toggle(recipe);}}/>)}</div></>;
}
