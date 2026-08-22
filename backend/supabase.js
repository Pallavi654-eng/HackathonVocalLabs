const { createClient } = require("@supabase/supabase-js");

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_KEY
);

async function saveReview(review) {
  const { data, error } = await supabase
    .from("reviews")
    .insert([
      {
        pr_number: review.pr_number,
        repository: review.repository,
        filename: review.filename,
        risk: review.risk,
        model: review.model,
        finding: review.finding,
        evidence: review.evidence,
        cost: review.cost,
      },
    ])
    .select();

  if (error) {
    throw new Error(`Supabase error: ${error.message}`);
  }

  return data;
}

module.exports = {
  saveReview,
};