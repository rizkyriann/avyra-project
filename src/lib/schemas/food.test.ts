import { describe, expect, it } from "vitest";
import { createUserFoodSchema } from "./food";

const categoryId = "clh3am9xk0000qwerty12345";

const validFood = {
  name: "Homemade granola",
  categoryId,
  servingType: "gram",
  servingWeight: 100,
  calories: 450,
  protein: 10,
  carbs: 60,
  fat: 18,
};

describe("createUserFoodSchema", () => {
  it("accepts required nutrition fields and defaults optional nutrients", () => {
    const result = createUserFoodSchema.parse(validFood);

    expect(result).toMatchObject({
      ...validFood,
      fiber: 0,
      sugar: 0,
      sodium: 0,
    });
  });

  it("requires an active-food category reference", () => {
    const result = createUserFoodSchema.safeParse({
      ...validFood,
      categoryId: undefined,
    });

    expect(result.success).toBe(false);
  });

  it("rejects negative nutrition and serving weights", () => {
    const result = createUserFoodSchema.safeParse({
      ...validFood,
      servingWeight: 0,
      calories: -1,
    });

    expect(result.success).toBe(false);
  });

  it("does not accept userId from the client", () => {
    const result = createUserFoodSchema.safeParse({
      ...validFood,
      userId: "user-owned-by-client",
    });

    expect(result.success).toBe(false);
  });
});
