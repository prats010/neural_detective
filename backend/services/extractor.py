"""
Entity Extractor — Uses Groq API to extract entities and relationships from text.
Builds NetworkX DiGraph from extraction results.
"""

import json
import os
import re
import networkx as nx
from groq import Groq
from typing import Optional

# Singleton Groq client
_groq_client: Optional[Groq] = None

EXTRACTION_SYSTEM_PROMPT = """You are an entity and relationship extraction engine. 
Extract ALL entities and relationships from the provided text.

Return ONLY valid JSON with this exact structure:
{
  "entities": [
    {
      "id": "unique_lowercase_snake_case_id",
      "label": "Human Readable Name",
      "type": "person|skill|company|concept|tool|date|location|other",
      "description": "Brief description of this entity based on context"
    }
  ],
  "relationships": [
    {
      "source": "entity_id_1",
      "target": "entity_id_2",
      "relation": "descriptive_relationship_label",
      "weight": 0.8
    }
  ]
}

Rules:
- Entity IDs must be lowercase with underscores, no spaces
- Types MUST be one of: person, skill, company, concept, tool, date, location, other
- Weight is a float from 0.0 to 1.0 indicating relationship strength
- Extract as many entities and relationships as you can find
- No markdown, no explanation, no code fences — ONLY the JSON object"""


def _get_groq_client() -> Groq:
    """Lazy-load the Groq client (singleton)."""
    global _groq_client
    if _groq_client is None:
        api_key = os.getenv("GROQ_API_KEY")
        if not api_key:
            raise ValueError("GROQ_API_KEY environment variable not set")
        _groq_client = Groq(api_key=api_key)
    return _groq_client


def _clean_json_response(text: str) -> str:
    """Strip markdown code fences or other wrapping from JSON response."""
    text = text.strip()
    # Remove ```json ... ``` wrapping
    if text.startswith("```"):
        text = re.sub(r"^```(?:json)?\s*\n?", "", text)
        text = re.sub(r"\n?```\s*$", "", text)
    return text.strip()


MODELS = [
    "llama-3.1-8b-instant",
]


def extract_entities(text: str) -> dict:
    """
    Extract entities and relationships from text using Groq API.
    Falls back to smaller model if primary model is rate-limited.
    Returns: { entities: [...], relationships: [...] }
    """
    client = _get_groq_client()

    # Truncate very long text to fit within context window
    max_chars = 6000
    if len(text) > max_chars:
        text = text[:max_chars]

    for model in MODELS:
        for attempt in range(2):  # Retry once per model
            try:
                print(f"Trying entity extraction with model: {model} (attempt {attempt + 1})")
                response = client.chat.completions.create(
                    messages=[
                        {"role": "system", "content": EXTRACTION_SYSTEM_PROMPT},
                        {"role": "user", "content": f"Extract entities and relationships from this text:\n\n{text}"},
                    ],
                    model=model,
                    response_format={"type": "json_object"},
                    temperature=0.1,
                    max_tokens=4096,
                )

                content = response.choices[0].message.content
                content = _clean_json_response(content)
                result = json.loads(content)

                # Validate structure
                if "entities" not in result:
                    result["entities"] = []
                if "relationships" not in result:
                    result["relationships"] = []

                print(f"Extraction succeeded with {model}: {len(result['entities'])} entities, {len(result['relationships'])} relationships")
                return result

            except Exception as e:
                error_str = str(e)
                is_rate_limit = "429" in error_str or "rate_limit" in error_str.lower()

                if is_rate_limit:
                    print(f"Rate limited on {model}, trying fallback...")
                    break  # Skip retries, move to next model immediately

                if attempt == 0:
                    continue  # Retry once for non-rate-limit errors

                print(f"Entity extraction failed with {model}: {e}")

    print("All models exhausted. Returning empty extraction.")
    return {"entities": [], "relationships": []}


def build_graph_from_extraction(extraction: dict) -> nx.DiGraph:
    """
    Build a NetworkX DiGraph from extraction results.
    """
    G = nx.DiGraph()

    # Add nodes
    for entity in extraction.get("entities", []):
        node_id = entity.get("id", "").strip()
        if not node_id:
            continue
        G.add_node(
            node_id,
            label=entity.get("label", node_id),
            type=entity.get("type", "other"),
            description=entity.get("description", ""),
        )

    # Add edges
    for rel in extraction.get("relationships", []):
        source = rel.get("source", "").strip()
        target = rel.get("target", "").strip()
        if not source or not target:
            continue

        # Ensure both nodes exist (auto-create if referenced but not in entities)
        if not G.has_node(source):
            G.add_node(source, label=source.replace("_", " ").title(), type="other", description="")
        if not G.has_node(target):
            G.add_node(target, label=target.replace("_", " ").title(), type="other", description="")

        weight = rel.get("weight", 0.5)
        if not isinstance(weight, (int, float)):
            weight = 0.5
        weight = max(0.0, min(1.0, float(weight)))

        G.add_edge(
            source,
            target,
            relation=rel.get("relation", "related_to"),
            weight=weight,
        )

    return G


def extract_and_build_graph(text: str) -> nx.DiGraph:
    """
    End-to-end: extract entities from text and build a NetworkX graph.
    """
    extraction = extract_entities(text)
    return build_graph_from_extraction(extraction)
