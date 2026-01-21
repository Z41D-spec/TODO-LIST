import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  Keyboard,
  Alert,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

type Todo = {
  id: string;
  title: string;
  done: boolean;
  createdAt: string;
};

type Filter = "ALL" | "ACTIVE" | "DONE";

const STORAGE_KEY = "@todo_list_v2";

export default function HomeScreen() {
  const [text, setText] = useState("");
  const [todos, setTodos] = useState<Todo[]>([]);
  const [loading, setLoading] = useState(true);

  // Edit mode
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState("");

  // Filter
  const [filter, setFilter] = useState<Filter>("ALL");

  // Load
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) setTodos(JSON.parse(raw));
      } catch (e) {
        console.log("Load error:", e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // Save
  useEffect(() => {
    if (loading) return;
    (async () => {
      try {
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
      } catch (e) {
        console.log("Save error:", e);
      }
    })();
  }, [todos, loading]);

  const remaining = useMemo(
    () => todos.filter((t) => !t.done).length,
    [todos]
  );

  const filteredTodos = useMemo(() => {
    if (filter === "ACTIVE") return todos.filter((t) => !t.done);
    if (filter === "DONE") return todos.filter((t) => t.done);
    return todos;
  }, [todos, filter]);

  const addTodo = () => {
    const trimmed = text.trim();
    if (!trimmed) return;

    const newTodo: Todo = {
      id: `${Date.now()}_${Math.random().toString(16).slice(2)}`,
      title: trimmed,
      done: false,
      createdAt: new Date().toISOString(),
    };

    setTodos((prev) => [newTodo, ...prev]);
    setText("");
    Keyboard.dismiss();
  };

  const toggleTodo = (id: string) => {
    setTodos((prev) =>
      prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t))
    );
  };

  const deleteTodo = (id: string) => {
    setTodos((prev) => prev.filter((t) => t.id !== id));
  };

  const startEdit = (todo: Todo) => {
    setEditingId(todo.id);
    setEditingText(todo.title);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditingText("");
  };

  const saveEdit = () => {
    if (!editingId) return;
    const trimmed = editingText.trim();
    if (!trimmed) return;

    setTodos((prev) =>
      prev.map((t) => (t.id === editingId ? { ...t, title: trimmed } : t))
    );
    cancelEdit();
    Keyboard.dismiss();
  };

  const clearDone = () => {
    const doneCount = todos.filter((t) => t.done).length;
    if (doneCount === 0) {
      Alert.alert("Info", "Belum ada todo yang selesai.");
      return;
    }

    Alert.alert("Hapus yang selesai?", `${doneCount} todo selesai akan dihapus.`, [
      { text: "Batal", style: "cancel" },
      {
        text: "Hapus",
        style: "destructive",
        onPress: () => setTodos((prev) => prev.filter((t) => !t.done)),
      },
    ]);
  };

  const clearAll = () => {
    if (todos.length === 0) return;
    Alert.alert("Hapus semua?", "Semua todo akan dihapus permanen.", [
      { text: "Batal", style: "cancel" },
      { text: "Hapus", style: "destructive", onPress: () => setTodos([]) },
    ]);
  };

  const FilterButton = ({ value, label }: { value: Filter; label: string }) => {
    const active = filter === value;
    return (
      <TouchableOpacity
        onPress={() => setFilter(value)}
        style={[styles.filterBtn, active && styles.filterBtnActive]}
      >
        <Text style={[styles.filterText, active && styles.filterTextActive]}>
          {label}
        </Text>
      </TouchableOpacity>
    );
  };

  const renderItem = ({ item }: { item: Todo }) => {
    const isEditing = editingId === item.id;

    return (
      <View style={styles.todoItem}>
        <TouchableOpacity
          onPress={() => toggleTodo(item.id)}
          style={[styles.check, item.done && styles.checkDone]}
        />

        <View style={{ flex: 1 }}>
          {isEditing ? (
            <TextInput
              value={editingText}
              onChangeText={setEditingText}
              style={styles.editInput}
              autoFocus
              returnKeyType="done"
              onSubmitEditing={saveEdit}
            />
          ) : (
            <Text style={[styles.todoText, item.done && styles.doneText]}>
              {item.title}
            </Text>
          )}
        </View>

        {isEditing ? (
          <View style={styles.rowActions}>
            <TouchableOpacity onPress={saveEdit} style={styles.actionBtn}>
              <Text style={styles.actionOk}>Simpan</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={cancelEdit} style={styles.actionBtn}>
              <Text style={styles.actionCancel}>Batal</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.rowActions}>
            <TouchableOpacity
              onPress={() => startEdit(item)}
              style={styles.actionBtn}
            >
              <Text style={styles.actionEdit}>Edit</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => deleteTodo(item.id)}
              style={styles.actionBtn}
            >
              <Text style={styles.actionDel}>Hapus</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* ✅ Judul sudah diubah dan ditengah */}
      <Text style={styles.title}>Todo List</Text>

      <Text style={styles.sub}>Sisa: {remaining} • Total: {todos.length}</Text>

      {/* Add */}
      <View style={styles.inputBox}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Tulis todo..."
          style={styles.input}
          returnKeyType="done"
          onSubmitEditing={addTodo}
        />
        <TouchableOpacity style={styles.btn} onPress={addTodo}>
          <Text style={styles.btnText}>Tambah</Text>
        </TouchableOpacity>
      </View>

      {/* Filters */}
      <View style={styles.filters}>
        <FilterButton value="ALL" label="All" />
        <FilterButton value="ACTIVE" label="Active" />
        <FilterButton value="DONE" label="Done" />
      </View>

      {/* Bulk actions */}
      <View style={styles.bulkRow}>
        <TouchableOpacity onPress={clearDone} style={styles.bulkBtn}>
          <Text style={styles.bulkText}></Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={clearAll} style={styles.bulkBtn}>
          <Text style={[styles.bulkText, { color: "#d00" }]}></Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={filteredTodos}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingVertical: 10 }}
        renderItem={renderItem}
        ListEmptyComponent={
          <Text style={styles.empty}>
            {filter === "ALL"
              ? ""
              : filter === "ACTIVE"
              ? "Tidak ada todo yang aktif."
              : "Belum ada todo yang selesai."}
          </Text>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 60, paddingHorizontal: 16 },

  // ✅ Title sudah di tengah dan lebih besar
  title: {
    fontSize: 22,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 10,
  },

  sub: { marginTop: 6, color: "#666" },

  inputBox: { flexDirection: "row", gap: 10, marginTop: 14 },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#ccc",
    padding: 10,
    borderRadius: 10,
  },
  btn: {
    backgroundColor: "black",
    paddingHorizontal: 15,
    justifyContent: "center",
    borderRadius: 10,
  },
  btnText: { color: "white", fontWeight: "bold" },

  filters: { flexDirection: "row", gap: 8, marginTop: 12 },
  filterBtn: {
    borderWidth: 1,
    borderColor: "#ddd",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 999,
  },
  filterBtnActive: { backgroundColor: "#111", borderColor: "#111" },
  filterText: { color: "#111", fontWeight: "600" },
  filterTextActive: { color: "#fff" },

  bulkRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 10,
  },
  bulkBtn: { paddingVertical: 6, paddingHorizontal: 6 },
  bulkText: { fontWeight: "700" },

  todoItem: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#eee",
    padding: 12,
    borderRadius: 12,
    marginBottom: 10,
    gap: 10,
  },
  check: {
    width: 20,
    height: 20,
    borderWidth: 2,
    borderColor: "black",
    borderRadius: 6,
  },
  checkDone: { backgroundColor: "black" },

  todoText: { fontSize: 16 },
  doneText: { textDecorationLine: "line-through", color: "gray" },

  editInput: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },

  rowActions: { flexDirection: "row", gap: 10 },
  actionBtn: { paddingVertical: 6, paddingHorizontal: 6 },
  actionEdit: { color: "#111", fontWeight: "700" },
  actionDel: { color: "#d00", fontWeight: "700" },
  actionOk: { color: "#0a7", fontWeight: "700" },
  actionCancel: { color: "#777", fontWeight: "700" },

  empty: { textAlign: "center", marginTop: 30, color: "gray" },
});
