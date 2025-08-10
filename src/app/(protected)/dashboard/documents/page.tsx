

'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Download, FileText, PlusCircle, Trash2, UploadCloud } from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import { useToast } from '@/hooks/use-toast';
import { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, addDoc, deleteDoc, doc, serverTimestamp, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Document } from '@/lib/types';
import { format } from 'date-fns';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { trackEvent } from '@/lib/analytics';

type DocumentWithId = Document & { id: string };

export default function DocumentsPage() {
  const { user, hoaId, role } = useAuth();
  const { toast } = useToast();
  const [documents, setDocuments] = useState<DocumentWithId[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [openUploadDialog, setOpenUploadDialog] = useState(false);
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
  const [docToDelete, setDocToDelete] = useState<DocumentWithId | null>(null);

  const [fileToUpload, setFileToUpload] = useState<File | null>(null);
  const [docTitle, setDocTitle] = useState('');
  const [docVisibility, setDocVisibility] = useState<'residents' | 'board'>('residents');
  const [isUploading, setIsUploading] = useState(false);

  const canManage = role === 'board' || role === 'owner';

  useEffect(() => {
    if (!hoaId) return;
    setIsLoading(true);

    const docsQuery = query(
      collection(db, 'documents'), 
      where('hoaId', '==', hoaId),
      orderBy('uploadedAt', 'desc')
    );

    const unsubscribe = onSnapshot(docsQuery, (snapshot) => {
      const fetchedDocs = snapshot.docs
        .map(doc => ({
          id: doc.id,
          ...doc.data(),
          uploadedAt: doc.data().uploadedAt?.toDate(),
        } as DocumentWithId))
        .filter(doc => canManage || doc.visibility !== 'board');
      
      setDocuments(fetchedDocs);
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [hoaId, canManage]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFileToUpload(e.target.files[0]);
      if (!docTitle) {
        setDocTitle(e.target.files[0].name.replace(/\.[^/.]+$/, ""));
      }
    }
  };

  const handleUpload = async () => {
    if (!fileToUpload || !docTitle || !hoaId || !user) {
      toast({ variant: 'destructive', title: 'Error', description: 'Please select a file and provide a title.' });
      return;
    }

    setIsUploading(true);
    
    // In a real implementation:
    // 1. Upload file to Firebase Storage `hoas/{hoaId}/docs/{uuid}/{filename}`
    //    const filePath = `hoas/${hoaId}/docs/${crypto.randomUUID()}/${fileToUpload.name}`;
    //    const storageRef = ref(storage, filePath);
    //    await uploadBytes(storageRef, fileToUpload);
    // 2. Get the file path.
    // For now, we simulate this and just store metadata in Firestore.
    const mockFilePath = `hoas/${hoaId}/docs/mock-path/${fileToUpload.name}`;


    try {
      const docRef = await addDoc(collection(db, 'documents'), {
        hoaId,
        title: docTitle,
        filePath: mockFilePath, // Use the actual path from storage
        uploadedAt: serverTimestamp(),
        uploadedBy: user.uid,
        tags: [], // Add tag input if needed later
        visibility: docVisibility,
        fileType: fileToUpload.type,
        fileSize: fileToUpload.size,
      });

      await trackEvent('document_uploaded', {
          hoaId,
          userId: user.uid,
          documentId: docRef.id,
          fileType: fileToUpload.type,
          fileSize: fileToUpload.size,
      });

      toast({ title: 'Success', description: 'Document uploaded successfully.' });
      setOpenUploadDialog(false);
      setFileToUpload(null);
      setDocTitle('');
      setDocVisibility('residents');
    } catch (error) {
      console.error("Error uploading document:", error);
      toast({ variant: 'destructive', title: 'Error', description: 'Failed to upload document.' });
    } finally {
      setIsUploading(false);
    }
  };

  const confirmDelete = (doc: DocumentWithId) => {
    setDocToDelete(doc);
    setOpenDeleteDialog(true);
  };

  const handleDelete = async () => {
    if (!docToDelete) return;
    try {
      // In a real implementation, also delete the file from Firebase Storage
      // const fileRef = ref(storage, docToDelete.filePath);
      // await deleteObject(fileRef);

      await deleteDoc(doc(db, 'documents', docToDelete.id));
      toast({ title: 'Success', description: 'Document deleted.' });
    } catch (error) {
      console.error("Error deleting document:", error);
      toast({ variant: 'destructive', title: 'Error', description: 'Failed to delete document.' });
    } finally {
      setOpenDeleteDialog(false);
      setDocToDelete(null);
    }
  };

  const handleDownload = (doc: DocumentWithId) => {
    // In a real implementation, get a signed URL from a callable function
    // and then open that URL.
    toast({ title: 'Info', description: `Download for ${doc.title} would start.`});
    // window.open(signedUrl, '_blank');
  }

  const formatBytes = (bytes: number, decimals = 2) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
  }

  return (
    <>
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-headline">Document Repository</h1>
          <p className="text-muted-foreground">Find all important HOA documents and forms here.</p>
        </div>
        {canManage && (
          <Dialog open={openUploadDialog} onOpenChange={setOpenUploadDialog}>
            <DialogTrigger asChild>
              <Button>
                <PlusCircle className="mr-2 h-4 w-4" />
                Upload Document
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Upload New Document</DialogTitle>
                <DialogDescription>Select a file and set its visibility for the community.</DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                    <Label htmlFor="title">Document Title</Label>
                    <Input id="title" value={docTitle} onChange={(e) => setDocTitle(e.target.value)} placeholder="e.g., Annual Budget 2024"/>
                </div>
                 <div className="space-y-2">
                  <Label htmlFor="visibility">Visibility</Label>
                   <Select value={docVisibility} onValueChange={(value: 'residents' | 'board') => setDocVisibility(value)}>
                      <SelectTrigger id="visibility">
                          <SelectValue placeholder="Select who can see this" />
                      </SelectTrigger>
                      <SelectContent>
                          <SelectItem value="residents">All Residents</SelectItem>
                          <SelectItem value="board">Board Members Only</SelectItem>
                      </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="file">File</Label>
                  <Input id="file" type="file" onChange={handleFileSelect} />
                  {fileToUpload && <p className="text-sm text-muted-foreground">{fileToUpload.name} ({formatBytes(fileToUpload.size)})</p>}
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setOpenUploadDialog(false)}>Cancel</Button>
                <Button onClick={handleUpload} disabled={isUploading}>
                  {isUploading ? 'Uploading...' : 'Upload'} <UploadCloud className="ml-2 h-4 w-4"/>
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </div>
      
      <Card className="shadow-md">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>File Name</TableHead>
                <TableHead>Size</TableHead>
                <TableHead>Date Uploaded</TableHead>
                <TableHead>Visibility</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={5} className="text-center">Loading documents...</TableCell></TableRow>
              ) : documents.length === 0 ? (
                <TableRow><TableCell colSpan={5} className="text-center">No documents found.</TableCell></TableRow>
              ) : (
                documents.map((doc) => (
                  <TableRow key={doc.id}>
                    <TableCell className="font-medium flex items-center gap-2">
                      <FileText className="h-4 w-4 text-primary" />
                      {doc.title}
                    </TableCell>
                    <TableCell>{formatBytes(doc.fileSize ?? 0)}</TableCell>
                    <TableCell>{doc.uploadedAt ? format(doc.uploadedAt, 'PP') : 'N/A'}</TableCell>
                    <TableCell>
                        <Badge variant={doc.visibility === 'board' ? 'secondary' : 'outline'}>
                            {doc.visibility}
                        </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" title="Download" onClick={() => handleDownload(doc)}>
                        <Download className="h-4 w-4" />
                      </Button>
                      {canManage && (
                        <Button variant="ghost" size="icon" className="text-destructive" title="Delete" onClick={() => confirmDelete(doc)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>

    <AlertDialog open={openDeleteDialog} onOpenChange={setOpenDeleteDialog}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Are you sure?</AlertDialogTitle>
          <AlertDialogDescription>
            This will permanently delete the document "{docToDelete?.title}". This action cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={handleDelete}>Delete</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    </>
  );
}
