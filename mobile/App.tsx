import { useEffect, useState, type ReactNode } from "react";
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  ActivityIndicator,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { AuthProvider, useAuth } from "./src/AuthContext";
import { api, API_URL } from "./src/api";
import type { Difficulty, MatchResult, MealType, Recipe, Ingredient } from "./src/types";

const colors = {
  green: "#2F7D69",
  dark: "#1D2B27",
  muted: "#718079",
  cream: "#F7F5EF",
  line: "#E5E9E5",
  white: "#FFFFFF",
};

const fallbackImage =
  "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&h=600&q=85";

function recipeImage(recipe: Recipe): string {
  if (!recipe.image || recipe.image.startsWith("/images/dishes/")) {
    const title = recipe.title.toLowerCase();
    if (title.includes("egg") || title.includes("omelette"))
      return "https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=900&h=600&q=85";
    if (title.includes("chicken"))
      return "https://images.unsplash.com/photo-1532550907401-a500c9a57435?auto=format&fit=crop&w=900&h=600&q=85";
    if (title.includes("pasta") || title.includes("spaghetti"))
      return "https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=900&h=600&q=85";
    if (title.includes("rice"))
      return "https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=900&h=600&q=85";
    if (title.includes("potato"))
      return "https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&w=900&h=600&q=85";
    if (title.includes("beef") || title.includes("steak"))
      return "https://images.unsplash.com/photo-1546964124-0cce460f38ef?auto=format&fit=crop&w=900&h=600&q=85";
  }
  if (recipe.image?.startsWith("/uploads/"))
    return `${API_URL}${recipe.image}`;
  return recipe.image || fallbackImage;
}

type AuthStackParamList = { Login: undefined; Register: undefined };
type AppStackParamList = {
  MainTabs: undefined;
  RecipeDetail: { id: string };
};
type TabParamList = { Dashboard: undefined; Search: undefined; Builder: undefined; Favourites: undefined; Pantry: undefined };

const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const AppStack = createNativeStackNavigator<AppStackParamList>();
const Tabs = createBottomTabNavigator<TabParamList>();

function Screen({ children, scroll = true }: { children: ReactNode; scroll?: boolean }) {
  if (scroll)
    return <SafeAreaView edges={["top"]} style={styles.screen}><ScrollView contentContainerStyle={styles.scroll}>{children}</ScrollView></SafeAreaView>;
  return <SafeAreaView edges={["top"]} style={styles.screen}>{children}</SafeAreaView>;
}

function RecipeCard({
  match,
  onPress,
  onFavourite,
}: {
  match: MatchResult;
  onPress: () => void;
  onFavourite?: () => void;
}) {
  const [failed, setFailed] = useState(false);
  return (
    <Pressable style={styles.recipeCard} onPress={onPress}>
      <Image
        source={{ uri: failed ? fallbackImage : recipeImage(match.recipe) }}
        style={styles.recipeImage}
        resizeMode="cover"
        onError={() => setFailed(true)}
      />
      {match.matchPercentage > 0 && (
        <View style={styles.matchBadge}><Text style={styles.matchText}>{match.matchPercentage}% match</Text></View>
      )}
      {onFavourite && (
        <Pressable style={styles.cardHeart} onPress={onFavourite} accessibilityLabel="Save favourite">
          <Ionicons name="heart-outline" size={18} color={colors.green} />
        </Pressable>
      )}
      <View style={styles.recipeBody}>
        <View style={styles.metaRow}>
          <Text style={styles.metaText}>◷ {match.recipe.cookingTime} min</Text>
          <Text style={styles.metaText}>{match.recipe.difficulty}</Text>
        </View>
        <Text style={styles.recipeTitle}>{match.recipe.title}</Text>
        {match.missingIngredients.length ? (
          <Text style={styles.missingText}>Missing: {match.missingIngredients.slice(0, 3).join(", ")}</Text>
        ) : (
          <Text style={styles.haveText}>You have everything!</Text>
        )}
      </View>
    </Pressable>
  );
}

function DashboardScreen({ navigation }: any) {
  const { user } = useAuth();
  const [matches, setMatches] = useState<MatchResult[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get<{ matches: MatchResult[] }>("/api/recipes/search")
      .then((response) => setMatches(response.data.matches.slice(0, 8)))
      .catch((error) => Alert.alert("Could not load recipes", error.message))
      .finally(() => setLoading(false));
  }, []);

  const saveFavourite = async (id: string) => {
    try {
      await api.post(`/api/favourites/${id}`);
      Alert.alert("Saved", "Added to Favourites");
    } catch (error) {
      Alert.alert("Could not save", error instanceof Error ? error.message : "Try again");
    }
  };

  return (
    <Screen>
      <View style={styles.hero}>
        <Text style={styles.eyebrow}>GOOD AFTERNOON</Text>
        <Text style={styles.heroTitle}>{user ? `Welcome back, ${user.name.split(" ")[0]}!` : "What will you cook today?"}</Text>
        <Text style={styles.heroCopy}>Turn the ingredients you have into something delicious.</Text>
        <Pressable style={styles.primaryButton} onPress={() => navigation.navigate("Builder")}>
          <Ionicons name="sparkles" size={18} color="#fff" />
          <Text style={styles.primaryButtonText}>Build a recipe</Text>
        </Pressable>
      </View>
      <Text style={styles.sectionTitle}>Discover</Text>
      {loading ? <ActivityIndicator color={colors.green} style={{ marginTop: 30 }} /> : (
        <View style={styles.recipeGrid}>
          {matches.map((match) => (
            <RecipeCard
              key={match.recipe._id}
              match={match}
              onPress={() => navigation.navigate("RecipeDetail", { id: match.recipe._id })}
              onFavourite={() => saveFavourite(match.recipe._id)}
            />
          ))}
        </View>
      )}
    </Screen>
  );
}

function SearchScreen({ navigation }: any) {
  const { user } = useAuth();
  const [ingredientInput, setIngredientInput] = useState("");
  const [ingredients, setIngredients] = useState<string[]>([]);
  const [matches, setMatches] = useState<MatchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const quick = ["Egg", "Tomato", "Onion", "Chicken", "Rice", "Potato", "Spinach", "Pasta"];

  useEffect(() => {
    if (user?.pantry?.length) setIngredients(user.pantry.map((item) => item.name));
  }, [user]);

  const search = async () => {
    setLoading(true);
    try {
      const response = await api.get<{ matches: MatchResult[] }>("/api/recipes/search", {
        params: { ingredients: ingredients.join(",") },
      });
      setMatches(response.data.matches);
    } catch (error) {
      Alert.alert("Search failed", error instanceof Error ? error.message : "Try again");
    } finally {
      setLoading(false);
    }
  };

  const add = (value: string) => {
    const clean = value.trim();
    if (clean && !ingredients.includes(clean)) setIngredients([...ingredients, clean]);
  };

  return (
    <Screen>
      <Text style={styles.eyebrow}>INGREDIENT SEARCH</Text>
      <Text style={styles.pageTitle}>What do you have?</Text>
      <View style={styles.searchRow}>
        <TextInput
          value={ingredientInput}
          onChangeText={setIngredientInput}
          onSubmitEditing={() => { add(ingredientInput); setIngredientInput(""); }}
          placeholder="Type an ingredient..."
          style={styles.searchInput}
        />
        <Pressable style={styles.addRound} onPress={() => { add(ingredientInput); setIngredientInput(""); }}><Ionicons name="add" size={22} color="#fff" /></Pressable>
      </View>
      <View style={styles.tagWrap}>
        {ingredients.map((ingredient) => (
          <Pressable key={ingredient} style={styles.tag} onPress={() => setIngredients(ingredients.filter((item) => item !== ingredient))}>
            <Text style={styles.tagText}>{ingredient}  ×</Text>
          </Pressable>
        ))}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.quickRow}>
        {quick.map((item) => <Pressable key={item} style={styles.quickChip} onPress={() => add(item)}><Text>{item}</Text></Pressable>)}
      </ScrollView>
      <Pressable style={styles.primaryButton} onPress={search}>
        <Ionicons name="search" size={18} color="#fff" />
        <Text style={styles.primaryButtonText}>{loading ? "Searching..." : "Find recipes"}</Text>
      </Pressable>
      {loading ? <ActivityIndicator color={colors.green} style={{ marginTop: 24 }} /> : (
        <View style={styles.recipeGrid}>
          {matches.map((match) => (
            <RecipeCard key={match.recipe._id} match={match} onPress={() => navigation.navigate("RecipeDetail", { id: match.recipe._id })} />
          ))}
        </View>
      )}
    </Screen>
  );
}

function BuilderScreen({ navigation }: any) {
  const { user } = useAuth();
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [ingredientName, setIngredientName] = useState("");
  const [quantity, setQuantity] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [time, setTime] = useState("30");
  const [difficulty, setDifficulty] = useState<Difficulty>("Easy");
  const [mealType, setMealType] = useState<MealType>("Lunch");
  const [steps, setSteps] = useState<string[]>([""]);
  const [photo, setPhoto] = useState<string>("");
  const [loading, setLoading] = useState(false);

  const addIngredient = () => {
    if (!ingredientName.trim() || !quantity.trim()) return;
    setIngredients([...ingredients, { name: ingredientName.trim(), quantity: quantity.trim() }]);
    setIngredientName("");
    setQuantity("");
  };

  const pickPhoto = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert("Permission needed", "Allow photo access to add a recipe image.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.85,
    });
    if (!result.canceled) setPhoto(result.assets[0]?.uri ?? "");
  };

  const createAndSave = async () => {
    if (!user) {
      Alert.alert("Sign in required", "Sign in to save your recipe.");
      return;
    }
    if (!ingredients.length) {
      Alert.alert("Add ingredients", "Include at least one ingredient.");
      return;
    }
    const validSteps = steps.map((step) => step.trim()).filter(Boolean);
    if (!validSteps.length) {
      Alert.alert("Add steps", "Include at least one cooking step.");
      return;
    }
    setLoading(true);
    try {
      const build = await api.post("/api/recipes/build", {
        ingredients,
        cookingTime: Number(time) || 30,
        difficulty,
        mealType,
      });
      let image = photo;
      if (photo) {
        const form = new FormData();
        form.append("image", {
          uri: photo,
          name: "recipe.jpg",
          type: "image/jpeg",
        } as never);
        const upload = await api.post("/api/recipes/upload", form, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        image = upload.data.image;
      }
      const draft = build.data.draft as Recipe;
      await api.post("/api/recipes", {
        ...draft,
        title: title.trim() || draft.title,
        description: description.trim() || draft.description,
        cookingTime: Number(time) || draft.cookingTime,
        difficulty,
        mealType,
        ingredients,
        steps: validSteps,
        image,
      });
      Alert.alert("Recipe saved", "Your new recipe is in My Recipes.", [
        { text: "View favourites", onPress: () => navigation.navigate("Favourites") },
        { text: "OK" },
      ]);
      setIngredients([]);
      setTitle("");
      setDescription("");
      setSteps([""]);
      setPhoto("");
    } catch (error) {
      Alert.alert("Could not save", error instanceof Error ? error.message : "Try again");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <Text style={styles.eyebrow}>RECIPE BUILDER</Text>
      <Text style={styles.pageTitle}>Create something new</Text>
      <View style={styles.panel}>
        <Text style={styles.panelTitle}>Ingredients</Text>
        <View style={styles.ingredientRow}>
          <TextInput style={[styles.field, { flex: 1 }]} value={ingredientName} onChangeText={setIngredientName} placeholder="Ingredient" />
          <TextInput style={[styles.field, { width: 100 }]} value={quantity} onChangeText={setQuantity} placeholder="Quantity" />
          <Pressable style={styles.addRound} onPress={addIngredient}><Ionicons name="add" size={22} color="#fff" /></Pressable>
        </View>
        {ingredients.map((item, index) => (
          <View style={styles.ingredientItem} key={`${item.name}-${index}`}>
            <Text><Text style={{ fontWeight: "800" }}>{item.quantity}</Text> {item.name}</Text>
            <Pressable onPress={() => setIngredients(ingredients.filter((_, itemIndex) => itemIndex !== index))}>
              <Ionicons name="close" size={18} color={colors.muted} />
            </Pressable>
          </View>
        ))}
      </View>
      <View style={styles.panel}>
        <Text style={styles.panelTitle}>Recipe details</Text>
        <TextInput style={styles.field} value={title} onChangeText={setTitle} placeholder="Recipe title (optional)" />
        <TextInput style={[styles.field, styles.textArea]} value={description} onChangeText={setDescription} placeholder="Short description" multiline />
        <View style={styles.optionRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Cooking time</Text>
            <TextInput style={styles.field} keyboardType="number-pad" value={time} onChangeText={setTime} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Difficulty</Text>
            <View style={styles.choiceRow}>
              {(["Easy", "Medium", "Hard"] as Difficulty[]).map((item) => (
                <Pressable key={item} style={[styles.choice, difficulty === item && styles.choiceActive]} onPress={() => setDifficulty(item)}>
                  <Text style={[styles.choiceText, difficulty === item && styles.choiceTextActive]}>{item}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        </View>
        <Text style={styles.label}>Meal type</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.quickRow}>
          {(["Breakfast", "Lunch", "Dinner", "Snack", "Dessert"] as MealType[]).map((item) => (
            <Pressable key={item} style={[styles.choice, mealType === item && styles.choiceActive]} onPress={() => setMealType(item)}>
              <Text style={[styles.choiceText, mealType === item && styles.choiceTextActive]}>{item}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>
      <View style={styles.panel}>
        <Text style={styles.panelTitle}>Recipe photo</Text>
        {photo ? <Image source={{ uri: photo }} style={styles.photoPreview} /> : <View style={styles.photoPlaceholder}><Ionicons name="image-outline" size={32} color={colors.muted} /></View>}
        <Pressable style={styles.secondaryButton} onPress={pickPhoto}><Ionicons name="camera-outline" size={18} color={colors.dark} /><Text style={styles.secondaryButtonText}>Choose photo</Text></Pressable>
      </View>
      <View style={styles.panel}>
        <Text style={styles.panelTitle}>Numbered steps</Text>
        {steps.map((step, index) => (
          <View style={styles.stepRow} key={index}>
            <View style={styles.stepNumber}><Text style={styles.stepNumberText}>{index + 1}</Text></View>
            <TextInput
              style={[styles.field, { flex: 1 }]}
              value={step}
              onChangeText={(value) => setSteps(steps.map((item, stepIndex) => stepIndex === index ? value : item))}
              placeholder={`Step ${index + 1}`}
              multiline
            />
            <Pressable onPress={() => setSteps(steps.filter((_, stepIndex) => stepIndex !== index))}><Ionicons name="trash-outline" size={18} color="#B44C3E" /></Pressable>
          </View>
        ))}
        <Pressable style={styles.secondaryButton} onPress={() => setSteps([...steps, ""])}>
          <Ionicons name="add" size={18} color={colors.dark} /><Text style={styles.secondaryButtonText}>Add step</Text>
        </Pressable>
      </View>
      <Pressable style={[styles.primaryButton, loading && { opacity: 0.6 }]} disabled={loading} onPress={createAndSave}>
        <Text style={styles.primaryButtonText}>{loading ? "Saving..." : "Create & save recipe"}</Text>
      </Pressable>
    </Screen>
  );
}

function RecipeDetailScreen({ route, navigation }: any) {
  const { id } = route.params as { id: string };
  const { user } = useAuth();
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [saved, setSaved] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    api.get<{ recipe: Recipe }>(`/api/recipes/${id}`)
      .then((response) => setRecipe(response.data.recipe))
      .catch((error) => Alert.alert("Could not load recipe", error.message));
  }, [id]);

  const toggleFavourite = async () => {
    if (!user) {
      Alert.alert("Sign in required", "Sign in to save favourites.");
      return;
    }
    try {
      if (saved) await api.delete(`/api/favourites/${id}`);
      else await api.post(`/api/favourites/${id}`);
      setSaved(!saved);
    } catch (error) {
      Alert.alert("Could not update favourites", error instanceof Error ? error.message : "Try again");
    }
  };

  if (!recipe) return <Screen scroll={false}><View style={styles.center}><ActivityIndicator color={colors.green} /></View></Screen>;
  return (
    <Screen>
      <Pressable style={styles.backButton} onPress={() => navigation.goBack()}><Ionicons name="chevron-back" size={20} color={colors.dark} /><Text>Back</Text></Pressable>
      <Image source={{ uri: failed ? fallbackImage : recipeImage(recipe) }} style={styles.detailImage} resizeMode="cover" onError={() => setFailed(true)} />
      <Text style={styles.eyebrow}>{recipe.mealType}</Text>
      <Text style={styles.detailTitle}>{recipe.title}</Text>
      <Text style={styles.detailDescription}>{recipe.description}</Text>
      <View style={styles.detailMeta}>
        <View style={styles.metaPill}><Text>◷ {recipe.cookingTime} min</Text></View>
        <View style={styles.metaPill}><Text>{recipe.difficulty}</Text></View>
      </View>
      <Pressable style={saved ? styles.secondaryButton : styles.primaryButton} onPress={toggleFavourite}>
        <Ionicons name={saved ? "heart" : "heart-outline"} size={18} color={saved ? colors.dark : "#fff"} />
        <Text style={saved ? styles.secondaryButtonText : styles.primaryButtonText}>{saved ? "Saved" : "Save favourite"}</Text>
      </Pressable>
      <View style={styles.panel}>
        <Text style={styles.panelTitle}>Ingredients</Text>
        {recipe.ingredients.map((item, index) => (
          <View style={styles.ingredientItem} key={`${item.name}-${index}`}>
            <Text style={{ color: colors.muted }}>{item.quantity}</Text>
            <Text style={{ fontWeight: "800" }}>{item.name}</Text>
          </View>
        ))}
      </View>
      <View style={styles.panel}>
        <Text style={styles.panelTitle}>Method</Text>
        {recipe.steps.map((step, index) => (
          <View style={styles.methodStep} key={index}>
            <View style={styles.stepNumber}><Text style={styles.stepNumberText}>{index + 1}</Text></View>
            <Text style={styles.methodText}>{step}</Text>
          </View>
        ))}
      </View>
    </Screen>
  );
}

function FavouritesScreen({ navigation }: any) {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);
  const load = () => {
    setLoading(true);
    api.get<{ favourites: Recipe[] }>("/api/favourites")
      .then((response) => setRecipes(response.data.favourites))
      .catch((error) => Alert.alert("Could not load favourites", error.message))
      .finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  const remove = async (id: string) => {
    try {
      await api.delete(`/api/favourites/${id}`);
      setRecipes(recipes.filter((recipe) => recipe._id !== id));
    } catch (error) {
      Alert.alert("Could not remove", error instanceof Error ? error.message : "Try again");
    }
  };

  return (
    <Screen>
      <Text style={styles.eyebrow}>YOUR COOKBOOK</Text>
      <Text style={styles.pageTitle}>Favourite recipes</Text>
      {loading ? <ActivityIndicator color={colors.green} /> : recipes.length ? (
        <View style={styles.recipeGrid}>
          {recipes.map((recipe) => (
            <RecipeCard
              key={recipe._id}
              match={{ recipe, matchPercentage: 100, matchedIngredients: [], missingIngredients: [] }}
              onPress={() => navigation.navigate("RecipeDetail", { id: recipe._id })}
              onFavourite={() => remove(recipe._id)}
            />
          ))}
        </View>
      ) : (
        <View style={styles.emptyState}><Ionicons name="heart-outline" size={42} color={colors.green} /><Text style={styles.emptyTitle}>No favourites yet</Text><Text style={styles.emptyCopy}>Save recipes to find them quickly here.</Text></View>
      )}
    </Screen>
  );
}

function PantryScreen() {
  const [items, setItems] = useState<Array<{ name: string }>>([]);
  const [input, setInput] = useState("");
  const { refreshUser } = useAuth();

  useEffect(() => {
    api.get<{ pantry: Array<{ name: string }> }>("/api/pantry")
      .then((response) => setItems(response.data.pantry))
      .catch((error) => Alert.alert("Could not load pantry", error.message));
  }, []);

  const save = async () => {
    try {
      await api.put("/api/pantry", { pantry: items });
      await refreshUser();
      Alert.alert("Pantry saved");
    } catch (error) {
      Alert.alert("Could not save pantry", error instanceof Error ? error.message : "Try again");
    }
  };

  return (
    <Screen>
      <Text style={styles.eyebrow}>YOUR INGREDIENTS</Text>
      <Text style={styles.pageTitle}>Pantry</Text>
      <View style={styles.panel}>
        <View style={styles.searchRow}>
          <TextInput style={[styles.searchInput, { flex: 1 }]} value={input} onChangeText={setInput} placeholder="Add an ingredient" onSubmitEditing={() => { if (input.trim()) { setItems([...items, { name: input.trim() }]); setInput(""); } }} />
          <Pressable style={styles.addRound} onPress={() => { if (input.trim()) { setItems([...items, { name: input.trim() }]); setInput(""); } }}><Ionicons name="add" size={22} color="#fff" /></Pressable>
        </View>
        {items.map((item, index) => (
          <View style={styles.ingredientItem} key={`${item.name}-${index}`}>
            <Text style={{ fontWeight: "700" }}>{item.name}</Text>
            <Pressable onPress={() => setItems(items.filter((_, itemIndex) => itemIndex !== index))}><Ionicons name="trash-outline" size={18} color={colors.muted} /></Pressable>
          </View>
        ))}
        <Pressable style={styles.primaryButton} onPress={save}><Text style={styles.primaryButtonText}>Save pantry</Text></Pressable>
      </View>
    </Screen>
  );
}

function LoginScreen({ navigation }: any) {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!email.trim() || !password) {
      Alert.alert("Missing details", "Enter your email and password.");
      return;
    }
    if (password.length < 8) {
      Alert.alert("Invalid password", "Password must be at least 8 characters.");
      return;
    }
    setLoading(true);
    try { await login(email.trim(), password); }
    catch (error) { Alert.alert("Sign in failed", error instanceof Error ? error.message : "Try again"); }
    finally { setLoading(false); }
  };

  return (
    <Screen>
      <View style={styles.authBrand}><View style={styles.brandMark}><Ionicons name="restaurant" size={22} color="#fff" /></View><Text style={styles.brandText}>RecipeHub</Text></View>
      <View style={styles.authCard}>
        <Text style={styles.eyebrow}>WELCOME BACK</Text>
        <Text style={styles.pageTitle}>Sign in</Text>
        <Text style={styles.label}>Email address</Text>
        <TextInput style={styles.field} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" placeholder="you@example.com" />
        <Text style={styles.label}>Password</Text>
        <TextInput style={styles.field} value={password} onChangeText={setPassword} secureTextEntry placeholder="At least 8 characters" />
        <Pressable style={[styles.primaryButton, loading && { opacity: 0.6 }]} disabled={loading} onPress={submit}><Text style={styles.primaryButtonText}>{loading ? "Signing in..." : "Sign in"}</Text></Pressable>
        <Pressable style={styles.authSwitch} onPress={() => navigation.navigate("Register")}><Text>New to RecipeHub? <Text style={{ color: colors.green, fontWeight: "800" }}>Create account</Text></Text></Pressable>
      </View>
    </Screen>
  );
}

function RegisterScreen({ navigation }: any) {
  const { register } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (name.trim().length < 2) {
      Alert.alert("Missing name", "Enter your full name.");
      return;
    }
    if (!email.trim()) {
      Alert.alert("Missing email", "Enter a valid email address.");
      return;
    }
    if (password.length < 8) {
      Alert.alert("Invalid password", "Password must be at least 8 characters.");
      return;
    }
    setLoading(true);
    try { await register(name.trim(), email.trim(), password); }
    catch (error) { Alert.alert("Registration failed", error instanceof Error ? error.message : "Try again"); }
    finally { setLoading(false); }
  };

  return (
    <Screen>
      <View style={styles.authBrand}><View style={styles.brandMark}><Ionicons name="restaurant" size={22} color="#fff" /></View><Text style={styles.brandText}>RecipeHub</Text></View>
      <View style={styles.authCard}>
        <Text style={styles.eyebrow}>CREATE ACCOUNT</Text>
        <Text style={styles.pageTitle}>Join RecipeHub</Text>
        <Text style={styles.label}>Full name</Text>
        <TextInput style={styles.field} value={name} onChangeText={setName} placeholder="Your name" />
        <Text style={styles.label}>Email address</Text>
        <TextInput style={styles.field} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" placeholder="you@example.com" />
        <Text style={styles.label}>Password</Text>
        <TextInput style={styles.field} value={password} onChangeText={setPassword} secureTextEntry placeholder="At least 8 characters" />
        <Pressable style={[styles.primaryButton, loading && { opacity: 0.6 }]} disabled={loading} onPress={submit}><Text style={styles.primaryButtonText}>{loading ? "Creating..." : "Create account"}</Text></Pressable>
        <Pressable style={styles.authSwitch} onPress={() => navigation.navigate("Login")}><Text>Already have an account? <Text style={{ color: colors.green, fontWeight: "800" }}>Sign in</Text></Text></Pressable>
      </View>
    </Screen>
  );
}

function MainTabs() {
  return (
    <Tabs.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.green,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { height: 68, paddingTop: 6, paddingBottom: 8, backgroundColor: "#fff", borderTopColor: colors.line },
        tabBarIcon: ({ color, size, focused }) => {
          const icons: Record<string, keyof typeof Ionicons.glyphMap> = {
            Dashboard: focused ? "home" : "home-outline",
            Search: focused ? "search" : "search-outline",
            Builder: focused ? "sparkles" : "sparkles-outline",
            Favourites: focused ? "heart" : "heart-outline",
            Pantry: focused ? "basket" : "basket-outline",
          };
          return <Ionicons name={icons[route.name]} size={size} color={color} />;
        },
      })}
    >
      <Tabs.Screen name="Dashboard" component={DashboardScreen} />
      <Tabs.Screen name="Search" component={SearchScreen} />
      <Tabs.Screen name="Builder" component={BuilderScreen} />
      <Tabs.Screen name="Favourites" component={FavouritesScreen} />
      <Tabs.Screen name="Pantry" component={PantryScreen} />
    </Tabs.Navigator>
  );
}

function AppNavigator() {
  const { user, loading } = useAuth();
  if (loading) return <SafeAreaView style={styles.center}><ActivityIndicator size="large" color={colors.green} /></SafeAreaView>;
  return (
    <NavigationContainer>
      {user ? (
        <AppStack.Navigator screenOptions={{ headerShown: false }}>
          <AppStack.Screen name="MainTabs" component={MainTabs} />
          <AppStack.Screen name="RecipeDetail" component={RecipeDetailScreen} />
        </AppStack.Navigator>
      ) : (
        <AuthStack.Navigator screenOptions={{ headerShown: false }}>
          <AuthStack.Screen name="Login" component={LoginScreen} />
          <AuthStack.Screen name="Register" component={RegisterScreen} />
        </AuthStack.Navigator>
      )}
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <AuthProvider><AppNavigator /></AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  scroll: { padding: 18, paddingBottom: 36 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.cream },
  hero: { backgroundColor: "#E4ECE3", borderRadius: 22, padding: 24, marginBottom: 18 },
  eyebrow: { color: colors.green, fontSize: 11, fontWeight: "900", letterSpacing: 1.5, marginBottom: 5 },
  heroTitle: { color: colors.dark, fontSize: 34, lineHeight: 40, fontWeight: "900", letterSpacing: -1 },
  heroCopy: { color: colors.muted, marginTop: 8, marginBottom: 18, lineHeight: 21 },
  pageTitle: { color: colors.dark, fontSize: 30, lineHeight: 36, fontWeight: "900", letterSpacing: -1, marginBottom: 16 },
  sectionTitle: { color: colors.dark, fontSize: 24, fontWeight: "900", marginTop: 4, marginBottom: 12 },
  primaryButton: { minHeight: 48, borderRadius: 12, backgroundColor: colors.green, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingHorizontal: 16, marginVertical: 8 },
  primaryButtonText: { color: "#fff", fontWeight: "800" },
  secondaryButton: { minHeight: 46, borderRadius: 12, borderWidth: 1, borderColor: colors.line, backgroundColor: "#fff", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingHorizontal: 14, marginVertical: 8 },
  secondaryButtonText: { color: colors.dark, fontWeight: "800" },
  recipeGrid: { gap: 14 },
  recipeCard: { backgroundColor: "#fff", borderRadius: 18, overflow: "hidden", borderWidth: 1, borderColor: colors.line },
  recipeImage: { width: "100%", height: 180, backgroundColor: "#E4EAE5" },
  matchBadge: { position: "absolute", top: 12, left: 12, backgroundColor: "#fff", borderRadius: 18, paddingHorizontal: 9, paddingVertical: 7 },
  matchText: { color: colors.green, fontSize: 12, fontWeight: "900" },
  cardHeart: { position: "absolute", top: 12, right: 12, width: 38, height: 38, borderRadius: 19, backgroundColor: "#fff", alignItems: "center", justifyContent: "center" },
  recipeBody: { padding: 14 },
  metaRow: { flexDirection: "row", justifyContent: "space-between" },
  metaText: { color: colors.muted, fontSize: 12 },
  recipeTitle: { color: colors.dark, fontSize: 18, fontWeight: "900", marginTop: 8, marginRight: 38 },
  missingText: { color: "#C2763A", fontSize: 12, marginTop: 5 },
  haveText: { color: colors.green, fontSize: 12, fontWeight: "800", marginTop: 5 },
  searchRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  searchInput: { height: 50, borderRadius: 12, borderWidth: 1, borderColor: colors.line, backgroundColor: "#fff", paddingHorizontal: 14 },
  addRound: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.green, alignItems: "center", justifyContent: "center" },
  tagWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginVertical: 12 },
  tag: { backgroundColor: "#EDF4EF", borderRadius: 18, paddingHorizontal: 12, height: 34, justifyContent: "center" },
  tagText: { color: colors.green, fontWeight: "800" },
  quickRow: { gap: 8, paddingVertical: 8 },
  quickChip: { height: 34, borderRadius: 17, borderWidth: 1, borderColor: colors.line, backgroundColor: "#fff", paddingHorizontal: 12, justifyContent: "center" },
  panel: { backgroundColor: "#fff", borderRadius: 16, borderWidth: 1, borderColor: colors.line, padding: 16, marginBottom: 14 },
  panelTitle: { color: colors.dark, fontSize: 18, fontWeight: "900", marginBottom: 12 },
  ingredientRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  field: { minHeight: 46, borderRadius: 9, borderWidth: 1, borderColor: colors.line, backgroundColor: "#fff", paddingHorizontal: 12, marginBottom: 8 },
  textArea: { minHeight: 74, textAlignVertical: "top", paddingTop: 12 },
  ingredientItem: { minHeight: 44, borderRadius: 9, backgroundColor: "#F2F5F1", flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 12, marginTop: 7 },
  optionRow: { flexDirection: "row", gap: 12 },
  label: { color: colors.muted, fontSize: 12, fontWeight: "800", marginBottom: 6, marginTop: 4 },
  choiceRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  choice: { minHeight: 34, borderRadius: 17, borderWidth: 1, borderColor: colors.line, backgroundColor: "#fff", paddingHorizontal: 10, justifyContent: "center", alignItems: "center" },
  choiceActive: { backgroundColor: colors.green, borderColor: colors.green },
  choiceText: { color: colors.dark, fontSize: 12, fontWeight: "700" },
  choiceTextActive: { color: "#fff" },
  photoPreview: { width: "100%", height: 180, borderRadius: 12, marginBottom: 4 },
  photoPlaceholder: { width: "100%", height: 180, borderRadius: 12, backgroundColor: "#EDF4EF", alignItems: "center", justifyContent: "center", marginBottom: 4 },
  stepRow: { flexDirection: "row", alignItems: "flex-start", gap: 8, marginBottom: 8 },
  stepNumber: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.green, alignItems: "center", justifyContent: "center", marginTop: 6 },
  stepNumberText: { color: "#fff", fontWeight: "900" },
  backButton: { flexDirection: "row", alignItems: "center", marginBottom: 10 },
  detailImage: { width: "100%", height: 240, borderRadius: 18, marginBottom: 16 },
  detailTitle: { color: colors.dark, fontSize: 34, lineHeight: 40, fontWeight: "900", letterSpacing: -1, marginBottom: 8 },
  detailDescription: { color: colors.muted, lineHeight: 22 },
  detailMeta: { flexDirection: "row", gap: 8, marginVertical: 12 },
  metaPill: { backgroundColor: "#EDF4EF", borderRadius: 18, height: 34, paddingHorizontal: 12, justifyContent: "center" },
  methodStep: { flexDirection: "row", alignItems: "flex-start", gap: 10, marginBottom: 12 },
  methodText: { flex: 1, lineHeight: 21, marginTop: 5 },
  emptyState: { minHeight: 380, backgroundColor: "#fff", borderRadius: 18, borderWidth: 1, borderColor: colors.line, alignItems: "center", justifyContent: "center", padding: 20 },
  emptyTitle: { color: colors.dark, fontSize: 20, fontWeight: "900", marginTop: 12 },
  emptyCopy: { color: colors.muted, marginTop: 6, textAlign: "center" },
  authBrand: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 32 },
  brandMark: { width: 44, height: 44, borderRadius: 12, backgroundColor: colors.green, alignItems: "center", justifyContent: "center" },
  brandText: { color: colors.dark, fontSize: 22, fontWeight: "900" },
  authCard: { backgroundColor: "#fff", borderRadius: 20, borderWidth: 1, borderColor: colors.line, padding: 20 },
  authSwitch: { alignItems: "center", marginTop: 14 },
});
