import type {
  Registry,
  RegistryCollisionPolicy,
  RegistryDefinition
} from "../types";

export function createRegistry<TDefinition extends RegistryDefinition>(
  initialDefinitions: TDefinition[] = []
): Registry<TDefinition> {
  const definitions = new Map<string, TDefinition>();

  function assertCanRegister(
    definition: TDefinition,
    collisionPolicy: RegistryCollisionPolicy
  ): void {
    if (!definition.id) {
      throw new Error("Registry definitions must include an id.");
    }
    if (collisionPolicy === "reject" && definitions.has(definition.id)) {
      throw new Error(`Registry definition already exists: ${definition.id}`);
    }
  }

  const registry: Registry<TDefinition> = {
    register(definition, options) {
      const collisionPolicy = options?.collisionPolicy ?? "reject";
      assertCanRegister(definition, collisionPolicy);
      definitions.set(definition.id, definition);
    },

    unregister(id) {
      return definitions.delete(id);
    },

    get(id) {
      return definitions.get(id);
    },

    list() {
      return Array.from(definitions.values());
    },

    extend(nextDefinitions, options) {
      nextDefinitions.forEach(definition => {
        registry.register(definition, options);
      });
    }
  };

  registry.extend(initialDefinitions);

  return registry;
}
