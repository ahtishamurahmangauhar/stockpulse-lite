import os
from dotenv import load_dotenv
from langchain_community.document_loaders import DirectoryLoader, TextLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_openai import OpenAIEmbeddings, ChatOpenAI
from langchain_community.vectorstores import FAISS

load_dotenv()

DOCS_DIR = "docs"
VECTOR_DIR = "vectorstore"


def build_or_load_vectorstore():
    embeddings = OpenAIEmbeddings()
    if os.path.exists(VECTOR_DIR) and os.path.exists(os.path.join(VECTOR_DIR, "index.faiss")):
        return FAISS.load_local(VECTOR_DIR, embeddings, allow_dangerous_deserialization=True)

    loader = DirectoryLoader(DOCS_DIR, glob="**/*.md", loader_cls=TextLoader)
    docs = loader.load()
    splitter = RecursiveCharacterTextSplitter(chunk_size=600, chunk_overlap=100)
    chunks = splitter.split_documents(docs)
    vs = FAISS.from_documents(chunks, embeddings)
    vs.save_local(VECTOR_DIR)
    return vs


def answer_query(question: str, analytics_summary: dict):
    q_lower = question.lower()
    numeric_keywords = ["top product", "most revenue", "total revenue", "how many orders", "aov", "average order", "this quarter", "slow-moving"]
    if any(k in q_lower for k in numeric_keywords):
        return {
            "answer": (
                f"Based on live analytics from the dataset: Total Revenue is £{analytics_summary['total_revenue']:,.2f} "
                f"across {analytics_summary['total_orders']:,} orders (AOV: £{analytics_summary['aov']:,.2f}). "
                f"Top revenue product: {analytics_summary['top_product']} (£{analytics_summary['top_product_revenue']:,.2f})."
            ),
            "sources": [{"title": "Live FastAPI Analytics Engine", "snippet": "Computed directly from cleaned Online Retail II transactions."}]
        }

    if not os.getenv("OPENAI_API_KEY"):
        return {
            "answer": "OPENAI_API_KEY is not configured. Set it in your .env file to enable LLM-powered RAG responses.",
            "sources": []
        }

    vs = build_or_load_vectorstore()
    results = vs.similarity_search(question, k=3)
    context = "\n\n".join([f"\n{d.page_content}" for d in results])

    llm = ChatOpenAI(model="gpt-4o-mini", temperature=0)
    prompt = (
        "You are StockPulse Lite's retail operations assistant. Answer strictly using the provided context. "
        "If the context does not contain the answer, say you do not have enough evidence.\n\n"
        f"Context:\n{context}\n\nQuestion: {question}"
    )
    response = llm.invoke(prompt)
    sources = [
        {"title": os.path.basename(d.metadata.get("source", "doc")), "snippet": d.page_content[:200] + "..."}
        for d in results
    ]
    return {"answer": response.content, "sources": sources}
