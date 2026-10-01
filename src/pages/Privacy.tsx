import { Link } from "react-router-dom";
import { Footer } from "@/components/Footer";

export function Privacy() {
  return (
    <>
      <main id="main" className="gutter pb-24 pt-32 md:pb-40 md:pt-44">
        <div className="mx-auto max-w-[820px]">
          <Link to="/" className="u-line text-[14px] font-medium">
            Voltar ao início
          </Link>
          <p className="eyebrow mt-16 text-muted">Privacidade</p>
          <h1 className="display-md mt-5 text-[clamp(44px,8vw,100px)]">Política de privacidade.</h1>
          <div className="mt-12 flex flex-col gap-10 text-[16px] leading-relaxed text-muted md:text-[18px]">
            <section>
              <h2 className="headline text-fg">Dados recolhidos</h2>
              <p className="mt-3">Quando envias um pedido de contacto, recolhemos apenas os dados que forneces no formulário, como nome, email, telefone, empresa, tipo de projeto, orçamento, prazo e mensagem.</p>
            </section>
            <section>
              <h2 className="headline text-fg">Utilização dos dados</h2>
              <p className="mt-3">Os dados são utilizados exclusivamente para responder ao teu pedido, compreender o projeto e entrar em contacto contigo. Não vendemos nem cedemos estes dados para fins de marketing.</p>
            </section>
            <section>
              <h2 className="headline text-fg">Armazenamento e conservação</h2>
              <p className="mt-3">Os pedidos podem ser armazenados para acompanhamento comercial e são mantidos durante a análise do projeto e, no máximo, até 90 dias após o último contacto, salvo necessidade legal diferente. Podes pedir a correção ou eliminação dos teus dados através de <a className="u-line text-fg" href="mailto:cheltonmahoze7@gmail.com">cheltonmahoze7@gmail.com</a>.</p>
            </section>
            <section>
              <h2 className="headline text-fg">Serviços de processamento</h2>
              <p className="mt-3">Para entregar a mensagem, podemos utilizar serviços de email, notificações ou armazenamento externo configurados pelo responsável do site. Esses serviços recebem apenas os dados necessários para responder ao pedido e são configurados para não utilizar os dados para marketing.</p>
            </section>
            <section>
              <h2 className="headline text-fg">Contacto</h2>
              <p className="mt-3">Para qualquer questão relacionada com privacidade ou dados pessoais, escreve para <a className="u-line text-fg" href="mailto:cheltonmahoze7@gmail.com">cheltonmahoze7@gmail.com</a>.</p>
            </section>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}

export default Privacy;
