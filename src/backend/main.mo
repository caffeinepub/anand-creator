import Map "mo:core/Map";
import Text "mo:core/Text";
import Int "mo:core/Int";
import Runtime "mo:core/Runtime";
import Time "mo:core/Time";
import Iter "mo:core/Iter";
import Order "mo:core/Order";
import Array "mo:core/Array";

actor {
  type SubjectType = {
    #DataStructures;
    #AI;
    #DBMS;
    #Custom : Text;
  };

  type Note = {
    subject : SubjectType;
    purpose : Text;
    content : Text;
    timestamp : Int;
  };

  let notes = Map.empty<Text, Note>();

  module SubjectType {
    public func compare(a : SubjectType, b : SubjectType) : Order.Order {
      switch (a, b) {
        case (#DataStructures, #DataStructures) { #equal };
        case (#AI, #AI) { #equal };
        case (#DBMS, #DBMS) { #equal };
        case (#Custom(t1), #Custom(t2)) { Text.compare(t1, t2) };
        case (#DataStructures, _) { #less };
        case (#AI, #DataStructures) { #greater };
        case (#AI, _) { #less };
        case (#DBMS, #Custom(_)) { #less };
        case (#DBMS, _) { #greater };
        case (#Custom(_), _) { #greater };
      };
    };
  };

  public shared ({ caller }) func createNote(id : Text, subject : SubjectType, purpose : Text, content : Text) : async () {
    if (notes.containsKey(id)) {
      Runtime.trap("Note with this ID already exists!");
    };

    let newNote : Note = {
      subject;
      purpose;
      content;
      timestamp = Time.now();
    };

    notes.add(id, newNote);
  };

  public query ({ caller }) func readNote(id : Text) : async Note {
    switch (notes.get(id)) {
      case (null) {
        Runtime.trap("Note not found!");
      };
      case (?note) {
        note;
      };
    };
  };

  public shared ({ caller }) func updateNote(id : Text, subject : SubjectType, purpose : Text, content : Text) : async () {
    switch (notes.get(id)) {
      case (null) {
        Runtime.trap("Note not found. Cannot update!");
      };
      case (?_) {
        let updatedNote : Note = {
          subject;
          purpose;
          content;
          timestamp = Time.now();
        };

        notes.add(id, updatedNote);
      };
    };
  };

  public shared ({ caller }) func deleteNote(id : Text) : async () {
    if (not notes.containsKey(id)) {
      Runtime.trap("Note not found. Cannot delete!");
    };
    notes.remove(id);
  };

  public query ({ caller }) func getNotesBySubject(subject : SubjectType) : async [Note] {
    notes.values().toArray().filter(
      func(note) {
        SubjectType.compare(note.subject, subject) == #equal;
      }
    );
  };

  public query ({ caller }) func getAllNotes() : async [Note] {
    notes.values().toArray();
  };
};
